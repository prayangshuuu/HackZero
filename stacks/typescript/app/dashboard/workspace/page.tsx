import { ActionButton, Page, Panel } from "../../../components/ui";
import { requireSession } from "../../../lib/session";
import { getWorkspace } from "../../../lib/workspace/data";

const action = "/dashboard/workspace/manage";
const input =
  "min-w-0 rounded-lg border border-slate-600 bg-slate-950 px-3 py-2";
const errors: Record<string, string> = {
  profile: "Enter a display name of up to 60 characters.",
  title: "Enter a project title of up to 100 characters.",
  limit: "This workspace has reached its limit of 50 projects.",
};

export default async function Workspace({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireSession();
  const { displayName, projects } = await getWorkspace(session.id);
  const { error = "" } = await searchParams;
  const message = Object.hasOwn(errors, error) ? errors[error] : undefined;
  return (
    <Page title="Workspace">
      {message && (
        <p role="alert" className="text-rose-300">
          {message}
        </p>
      )}
      <Panel title="Profile">
        <form
          action={action}
          method="post"
          className="flex flex-wrap items-end gap-3"
        >
          <label className="grid gap-1">
            Display name
            <input
              className={input}
              name="name"
              defaultValue={displayName}
              maxLength={60}
              required
            />
          </label>
          <ActionButton name="intent" value="save-profile">
            Save profile
          </ActionButton>
        </form>
      </Panel>
      <Panel title="Projects">
        <form
          action={action}
          method="post"
          className="flex flex-wrap items-end gap-3"
        >
          <label className="grid gap-1">
            New project title
            <input className={input} name="title" maxLength={100} required />
          </label>
          <ActionButton name="intent" value="add-project">
            Add project
          </ActionButton>
        </form>
        {projects.length ? (
          <ul className="space-y-3 pt-3">
            {projects.map((project) => (
              <li key={project.id}>
                <form
                  action={action}
                  method="post"
                  className="flex flex-wrap items-end gap-3"
                >
                  <input type="hidden" name="id" value={project.id} />
                  <label className="grid gap-1">
                    Project title
                    <input
                      className={input}
                      name="title"
                      defaultValue={project.title}
                      maxLength={100}
                      required
                    />
                  </label>
                  <ActionButton name="intent" value="rename-project" secondary>
                    Rename
                  </ActionButton>
                  <ActionButton
                    name="intent"
                    value="delete-project"
                    formNoValidate
                    secondary
                  >
                    Delete
                  </ActionButton>
                </form>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-slate-300">No projects yet.</p>
        )}
        <form action={action} method="post">
          <ActionButton name="intent" value="seed" secondary>
            Load sample data
          </ActionButton>
        </form>
      </Panel>
    </Page>
  );
}
