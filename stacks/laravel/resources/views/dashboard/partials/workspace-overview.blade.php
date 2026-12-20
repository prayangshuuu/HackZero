@if (Route::has('workspace.index') || Route::has('toolkit.tasks') || Route::has('support.index'))
    <div class="workspace-overview">
        <section class="workspace-card">
            <h2>Your workspace</h2>
            <dl class="workspace-facts">
                @if (Route::has('workspace.index'))
                    <div><dt>Projects</dt><dd>{{ number_format($member['projects']) }}</dd></div>
                    <div><dt>Private files</dt><dd>{{ number_format($member['files']) }}</dd></div>
                @endif
                @if (Route::has('toolkit.tasks'))
                    <div><dt>Tasks</dt><dd>{{ number_format($member['tasks']) }}</dd></div>
                @endif
                @if (Route::has('support.index'))
                    <div><dt>Open tickets</dt><dd>{{ number_format($member['openTickets']) }}</dd></div>
                @endif
            </dl>
            @if (Route::has('workspace.index'))
                <div class="workspace-card-footer">
                    <a class="button outline" href="{{ route('workspace.index') }}">Open workspace</a>
                </div>
            @endif
        </section>
        @if (Route::has('toolkit.tasks'))
            <section class="workspace-card">
                <h2>Task progress</h2>
                <div class="workspace-progress">
                    @if ($member['tasks'])
                        <p><strong>{{ number_format($member['completedTasks']) }}</strong> of {{ number_format($member['tasks']) }} tasks completed</p>
                        <progress aria-label="Completed tasks" value="{{ $member['completedTasks'] }}" max="{{ $member['tasks'] }}"></progress>
                    @else
                        <p>Task progress appears here after you create your first task.</p>
                        <a href="{{ route('toolkit.tasks') }}">Open tasks</a>
                    @endif
                </div>
            </section>
        @endif
    </div>
@endif

@if (Route::has('workspace.index'))
    <section class="dashboard-panel workspace-projects">
        <div class="workspace-projects-header">
            <div>
                <p class="dashboard-label">Workspace</p>
                <h2>Your projects</h2>
                <p>Pick up a recent project or open the workspace to create one.</p>
            </div>
            <a class="button" href="{{ route('workspace.index') }}">Open projects</a>
        </div>
        @if ($recentProjects->isEmpty())
            <p class="workspace-empty">No projects yet.</p>
        @else
            <ul class="workspace-dashboard-list">
                @foreach ($recentProjects as $project)
                    <li><a href="{{ route('workspace.projects.edit', $project->id) }}"><strong>{{ $project->title }}</strong><span class="workspace-row-action" aria-hidden="true">Open</span></a></li>
                @endforeach
            </ul>
        @endif
    </section>
@endif
