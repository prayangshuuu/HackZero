<?php

namespace App\Http\Controllers;

use App\Models\SupportTicket;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\View\View;

final class SupportTicketsController
{
    public function index(Request $request): View
    {
        $query = SupportTicket::query()->orderByDesc('updated_at')->orderByDesc('id');
        if (! $request->user()->is_staff || $request->user()->is_demo) {
            $query->where('requester_id', $request->user()->id);
        }

        return view('support_tickets.index', [
            'tickets' => $query->limit(50)->get(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'subject' => ['required', 'string', 'max:160'],
            'description' => ['required', 'string', 'max:4000'],
            'priority' => ['required', 'in:low,medium,high,urgent'],
        ]);

        $ticket = SupportTicket::query()->create([
            'subject' => trim($data['subject']),
            'description' => trim($data['description']),
            'status' => 'open',
            'priority' => $data['priority'],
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

        return redirect()->route('support.index');
    }

    public function show(Request $request, int $id): View
    {
        return view('support_tickets.show', ['ticket' => $this->ticket($request, $id)]);
    }

    public function editContent(Request $request, int $id): RedirectResponse
    {
        $data = $request->validate([
            'subject' => ['required', 'string', 'max:160'],
            'description' => ['required', 'string', 'max:4000'],
        ]);

        $this->ticket($request, $id)->update($data);

        return to_route('support.show', $id)->with('status', 'Ticket updated.');
    }

    public function destroy(Request $request, int $id): RedirectResponse
    {
        $request->validate(['confirm' => ['accepted']]);
        $this->ticket($request, $id)->delete();

        return to_route('support.index')->with('status', 'Ticket deleted.');
    }

    private function ticket(Request $request, int $id): SupportTicket
    {
        $user = $request->user();
        $query = SupportTicket::query();
        if (! $user->is_staff || $user->is_demo) {
            $query->where('requester_id', $user->id);
        }

        return $query->findOrFail($id);
    }

    public function update(Request $request, int $id): RedirectResponse
    {
        if (! $request->user()->is_staff || $request->user()->is_demo) {
            abort(403, 'Staff access required.');
        }

        $ticket = SupportTicket::query()->findOrFail($id);
        $data = $request->validate([
            'status' => ['required', 'in:open,in_progress,resolved,closed'],
            'assigned_to_name' => ['nullable', 'string', 'max:150'],
        ]);

        $staffName = trim((string) ($data['assigned_to_name'] ?? ''));
        $ticket->update([
            'status' => $data['status'],
            'assigned_to_id' => $staffName !== '' ? (string) $request->user()->id : null,
            'assigned_to_name' => $staffName !== '' ? $staffName : null,
        ]);

        return redirect()->route('support.index');
    }
}
