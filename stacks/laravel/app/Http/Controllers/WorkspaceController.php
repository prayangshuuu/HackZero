<?php

namespace App\Http\Controllers;

use App\Mail\WorkspaceTestMessage;
use App\Workspace\Records;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

final class WorkspaceController
{
    public function index(Request $request): Response
    {
        $records = $this->records($request);

        return response()->view('workspace.index', [
            'projects' => $records->projects()->orderByDesc('id')->get(),
            'files' => $records->files()->orderByDesc('id')->get(['id', 'name']),
            'notifications' => $records->notifications()->orderByDesc('id')->limit(30)->get(),
            'canDeliver' => $request->user()->is_staff && $this->emailAddresses() !== null,
        ])->header('Cache-Control', 'private, no-store');
    }

    public function createProject(Request $request): RedirectResponse
    {
        $data = $this->projectFields($request);
        $records = $this->records($request);

        DB::transaction(function () use ($records, $data): void {
            $records->lockOwner();
            if ($records->projects()->count() >= 50) {
                throw ValidationException::withMessages(['title' => 'This workspace supports up to 50 projects.']);
            }

            $records->projects()->insert($data + ['user_id' => $records->owner]);
        });

        return to_route('workspace.index');
    }

    public function editProject(Request $request, int $id): Response
    {
        $project = $this->records($request)->projects()->where('id', $id)->first();
        abort_if($project === null, 404);

        return response()->view('workspace.edit', ['project' => $project])
            ->header('Cache-Control', 'private, no-store');
    }

    public function updateProject(Request $request, int $id): RedirectResponse
    {
        $project = $this->records($request)->projects()->where('id', $id);
        abort_unless($project->exists(), 404);
        $project->update($this->projectFields($request));

        return to_route('workspace.index');
    }

    public function deleteProject(Request $request, int $id): RedirectResponse
    {
        abort_unless($this->records($request)->projects()->where('id', $id)->delete(), 404);

        return to_route('workspace.index');
    }

    public function upload(Request $request): RedirectResponse
    {
        $request->validate(['file' => ['required', 'file', 'max:256']]);
        $file = $request->file('file');
        $name = trim(substr(preg_replace('/[^A-Za-z0-9._ -]/', '_', $file->getClientOriginalName()), 0, 100));
        $name = trim($name, '.') === '' ? 'download' : $name;
        $data = $file->get();
        if ($data === false || $data === '') {
            throw ValidationException::withMessages(['file' => 'Choose a nonempty file up to 256 KiB.']);
        }
        $records = $this->records($request);

        DB::transaction(function () use ($records, $name, $data): void {
            $records->lockOwner();
            if ($records->files()->count() >= 10) {
                throw ValidationException::withMessages(['file' => 'Delete a file before adding another.']);
            }

            $records->files()->insert([
                'user_id' => $records->owner,
                'name' => $name,
                'content' => base64_encode($data),
            ]);
            $records->notify('File uploaded', $name);
        });

        return to_route('workspace.index');
    }

    public function download(Request $request, int $id): Response
    {
        $file = $this->records($request)->files()->where('id', $id)->first();
        abort_if($file === null, 404);
        $content = base64_decode($file->content, true);
        abort_if($content === false, 404);

        return response($content, 200, [
            'Content-Type' => 'application/octet-stream',
            'Content-Disposition' => 'attachment; filename="'.$file->name.'"',
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
        ]);
    }

    public function deleteFile(Request $request, int $id): RedirectResponse
    {
        abort_unless($this->records($request)->files()->where('id', $id)->delete(), 404);

        return to_route('workspace.index');
    }

    public function email(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'intent' => ['required', 'in:preview,deliver'],
            'message' => ['required', 'string', 'max:500'],
        ]);
        $records = $this->records($request);

        if ($data['intent'] === 'preview') {
            $records->notify('Email preview', $data['message']);

            return to_route('workspace.index');
        }

        $addresses = $this->emailAddresses();
        abort_unless($request->user()->is_staff && $addresses !== null, 403);
        try {
            $accepted = Mail::mailer('workspace')->to($addresses['recipient'])
                ->send(new WorkspaceTestMessage($addresses['sender'], $data['message'])) !== null;
        } catch (TransportExceptionInterface) {
            $accepted = false;
        }

        $records->notify('Email delivery', $accepted ? 'Accepted by the mail transport' : 'Mail transport did not confirm acceptance');

        return to_route('workspace.index');
    }

    public function markRead(Request $request): RedirectResponse
    {
        $this->records($request)->notifications()->where('read', false)->update(['read' => true]);

        return to_route('workspace.index');
    }

    private function projectFields(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:100'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);
    }

    private function records(Request $request): Records
    {
        return new Records($request->user()->id);
    }

    private function emailAddresses(): ?array
    {
        $sender = config('mail.workspace.sender');
        $recipient = config('mail.workspace.recipient');
        $mailer = config('mail.mailers.workspace');
        if (! filter_var($sender, FILTER_VALIDATE_EMAIL) || ! filter_var($recipient, FILTER_VALIDATE_EMAIL)
            || empty($mailer['host']) || empty($mailer['username']) || empty($mailer['password'])) {
            return null;
        }

        return ['sender' => $sender, 'recipient' => $recipient];
    }
}
