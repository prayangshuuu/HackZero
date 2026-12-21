<?php

namespace App\Http\Controllers\Api;

use App\Http\Api\ApiError;
use App\Models\SupportTicket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

final class SupportTicketsApiController
{
    public function index(Request $request): JsonResponse
    {
        $query = SupportTicket::query()->orderByDesc('updated_at')->orderByDesc('id');
        if (! $request->user()->is_staff) {
            $query->where('requester_id', $request->user()->id);
        }
        if ($status = $request->query('status')) {
            if (! in_array($status, ['open', 'in_progress', 'resolved', 'closed'], true)) {
                throw new ApiError(400, 'invalid_request', 'Invalid status filter.');
            }
            $query->where('status', $status);
        }

        return response()->json([
            'tickets' => $query->limit(50)->get()->map(fn (SupportTicket $t) => $t->toPayload())->all(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'subject' => ['required', 'string', 'min:1', 'max:160'],
            'description' => ['required', 'string', 'min:1', 'max:4000'],
            'priority' => ['sometimes', 'in:low,medium,high,urgent'],
        ]);

        $ticket = SupportTicket::query()->create([
            'subject' => trim($data['subject']),
            'description' => trim($data['description']),
            'status' => 'open',
            'priority' => $data['priority'] ?? 'medium',
            'requester_id' => $request->user()->id,
            'requester_name' => $request->user()->name,
            'staff_notes' => '',
        ]);

        if (Schema::hasTable('audit_logs')) {
            DB::table('audit_logs')->insert([
                'actor_id' => (string) $request->user()->id,
                'actor_name' => $request->user()->name,
                'actor_role' => $request->user()->is_staff ? 'admin' : 'user',
                'action' => 'ticket.created',
                'resource_type' => 'support_ticket',
                'resource_id' => (string) $ticket->id,
                'summary' => 'Created support ticket: '.$ticket->subject,
                'changes' => json_encode(['priority' => $ticket->priority]),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        return response()->json(['ticket' => $ticket->toPayload()], 201);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $ticket = SupportTicket::query()->find($id);
        if ($ticket === null) {
            throw new ApiError(404, 'not_found', 'Support ticket not found.');
        }
        if (! $request->user()->is_staff && $ticket->requester_id !== $request->user()->id) {
            throw new ApiError(403, 'forbidden', 'You do not own this ticket.');
        }

        return response()->json(['ticket' => $ticket->toPayload()]);
    }

    public function destroy(Request $request, int $id): Response
    {
        $ticket = SupportTicket::query()->find($id);
        if ($ticket === null) {
            throw new ApiError(404, 'not_found', 'Support ticket not found.');
        }
        $user = $request->user();
        if ((! $user->is_staff || $user->is_demo) && $ticket->requester_id !== $user->id) {
            throw new ApiError(403, 'forbidden', 'You do not own this ticket.');
        }
        $ticket->delete();

        return response()->noContent();
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $ticket = SupportTicket::query()->find($id);
        if ($ticket === null) {
            throw new ApiError(404, 'not_found', 'Support ticket not found.');
        }
        $isAdmin = (bool) $request->user()->is_staff;
        if (! $isAdmin && $ticket->requester_id !== $request->user()->id) {
            throw new ApiError(403, 'forbidden', 'You do not own this ticket.');
        }

        $data = $request->validate([
            'subject' => ['sometimes', 'string', 'min:1', 'max:160'],
            'description' => ['sometimes', 'string', 'min:1', 'max:4000'],
            'status' => ['sometimes', 'in:open,in_progress,resolved,closed'],
            'priority' => ['sometimes', 'in:low,medium,high,urgent'],
            'assignedToId' => ['sometimes', 'nullable', 'string', 'max:64'],
            'assignedToName' => ['sometimes', 'nullable', 'string', 'max:150'],
            'staffNotes' => ['sometimes', 'string', 'max:2000'],
        ]);

        if (! $isAdmin && (
            array_key_exists('status', $data)
            || array_key_exists('priority', $data)
            || array_key_exists('assignedToId', $data)
            || array_key_exists('assignedToName', $data)
            || array_key_exists('staffNotes', $data)
        )) {
            throw new ApiError(403, 'forbidden', 'Only staff can change ticket queue status or ownership.');
        }

        if (array_key_exists('subject', $data)) {
            $ticket->subject = trim($data['subject']);
        }
        if (array_key_exists('description', $data)) {
            $ticket->description = trim($data['description']);
        }
        if (array_key_exists('status', $data)) {
            $ticket->status = $data['status'];
        }
        if (array_key_exists('priority', $data)) {
            $ticket->priority = $data['priority'];
        }
        if (array_key_exists('assignedToId', $data)) {
            $ticket->assigned_to_id = $data['assignedToId'];
        }
        if (array_key_exists('assignedToName', $data)) {
            $ticket->assigned_to_name = $data['assignedToName'];
        }
        if (array_key_exists('staffNotes', $data)) {
            $ticket->staff_notes = $data['staffNotes'];
        }
        $ticket->save();

        return response()->json(['ticket' => $ticket->toPayload()]);
    }
}
