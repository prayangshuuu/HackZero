<?php

namespace App\Http\Controllers;

use App\Toolkit\TextReport;
use App\Workspace\Records;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\ViewErrorBag;
use Illuminate\Validation\ValidationException;

final class ToolkitController
{
    public function index(Request $request): Response
    {
        $records = new Records($request->user()->id);

        return $this->private('toolkit.index', ['metrics' => [
            'Projects' => $records->projects()->count(),
            'Private files' => $records->files()->count(),
            'Open tasks' => $this->ownedTasks($request)->where('done', false)->count(),
            'Unread notifications' => $records->notifications()->where('read', false)->count(),
        ]]);
    }

    private function ownedTasks(Request $request): Builder
    {
        return DB::table('toolkit_tasks')->where('user_id', $request->user()->id);
    }

    public function taskList(Request $request): Response
    {
        return $this->private('toolkit.tasks', [
            'tasks' => $this->ownedTasks($request)->orderBy('done')->orderByDesc('id')->get(),
        ]);
    }

    public function createTask(Request $request): RedirectResponse
    {
        $data = $request->validate(['title' => ['required', 'string', 'max:120']]);
        $records = new Records($request->user()->id);

        DB::transaction(function () use ($request, $records, $data): void {
            $records->lockOwner();
            if ($this->ownedTasks($request)->count() >= 50) {
                throw ValidationException::withMessages(['title' => 'This workspace supports up to 50 tasks.']);
            }

            DB::table('toolkit_tasks')->insert(['user_id' => $records->owner, 'title' => $data['title']]);
        });

        return to_route('toolkit.tasks');
    }

    public function taskAction(Request $request, int $id): RedirectResponse
    {
        $intent = $request->input('intent');
        abort_unless(in_array($intent, ['complete', 'reopen', 'delete'], true), 400);
        $task = $this->ownedTasks($request)->where('id', $id);
        abort_unless($task->exists(), 404);
        $intent === 'delete' ? $task->delete() : $task->update(['done' => $intent === 'complete']);

        return to_route('toolkit.tasks');
    }

    public function text(Request $request): Response
    {
        if (! $request->isMethod('post')) {
            return $this->private('toolkit.text', ['result' => null, 'text' => '']);
        }

        // Render directly instead of redirecting so submitted text is never flashed to the session store.
        $validator = Validator::make($request->only('text'), ['text' => ['required', 'string', 'max:12000']]);
        if ($validator->fails()) {
            return $this->private('toolkit.text', [
                'result' => null,
                'text' => '',
                'errors' => (new ViewErrorBag)->put('default', $validator->errors()),
            ], 422);
        }

        $text = $validator->validated()['text'];

        return $this->private('toolkit.text', ['result' => TextReport::from($text), 'text' => $text]);
    }

    private function private(string $view, array $data, int $status = 200): Response
    {
        return response()->view($view, $data, $status)->header('Cache-Control', 'private, no-store');
    }
}
