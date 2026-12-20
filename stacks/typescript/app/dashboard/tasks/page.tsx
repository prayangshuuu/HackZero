import { ActionButton, Page, Panel } from "../../../components/ui";
import { requireSession } from "../../../lib/session";
import { getTasks } from "../../../lib/tasks/data";

const action = "/dashboard/tasks/manage";

export default async function Tasks({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await requireSession();
  const tasks = await getTasks(id);
  const { error } = await searchParams;
  return (
    <Page title="Tasks">
      <Panel title="Add a task">
        <form
          action={action}
          method="post"
          className="flex flex-wrap items-end gap-3"
        >
          <label className="grid gap-1">
            Task title
            <input
              name="title"
              required
              maxLength={120}
              className="rounded border border-slate-600 p-2"
            />
          </label>
          <ActionButton name="intent" value="add">
            Add task
          </ActionButton>
        </form>
        {error === "title" && (
          <p role="alert">Enter a title of up to 120 characters.</p>
        )}
        {error === "limit" && (
          <p role="alert">This workspace supports 50 tasks.</p>
        )}
      </Panel>
      <Panel title="Task list">
        {tasks.length ? (
          <ul className="space-y-3">
            {tasks.map((task) => (
              <li
                key={task.id}
                className="rounded-lg border border-slate-800 p-3"
              >
                <form
                  action={action}
                  method="post"
                  className="flex flex-wrap items-center gap-3"
                >
                  <input type="hidden" name="id" value={task.id} />
                  <span
                    className={
                      task.done
                        ? "break-words text-slate-400 line-through"
                        : "break-words"
                    }
                  >
                    {task.title}
                  </span>
                  <ActionButton
                    name="intent"
                    value={task.done ? "reopen" : "complete"}
                    secondary
                  >
                    {task.done ? "Reopen" : "Complete"}
                  </ActionButton>
                  <ActionButton name="intent" value="delete" secondary>
                    Delete task
                  </ActionButton>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p>No tasks yet.</p>
        )}
      </Panel>
    </Page>
  );
}
