import { ActionButton, Page, Panel } from "../../../components/ui";
import { requireSession } from "../../../lib/session";
import { listManagedUsers } from "../../../lib/user-management";

export default async function UsersPage() {
  await requireSession("operator");
  const users = await listManagedUsers();
  return (
    <Page title="User management" subtitle="Administration">
      <Panel title="Create user">
        <form
          action="/dashboard/users/manage"
          method="post"
          className="grid gap-3 sm:grid-cols-4"
        >
          <input type="hidden" name="intent" value="create" />
          <input
            name="name"
            type="text"
            placeholder="Name"
            required
            className="rounded-xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-3 py-2 text-sm"
          />
          <input
            name="email"
            type="email"
            placeholder="Email"
            required
            className="rounded-xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-3 py-2 text-sm"
          />
          <input
            name="password"
            aria-label="Temporary password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={128}
          />
          <select
            name="role"
            className="rounded-xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-3 py-2 text-sm"
          >
            <option value="member">Member</option>
            <option value="operator">Operator</option>
          </select>
          <ActionButton type="submit">Add user</ActionButton>
        </form>
      </Panel>
      <Panel title={`Users (${users.length})`}>
        {users.length === 0 ? (
          <p className="text-sm opacity-75">No managed users yet.</p>
        ) : (
          <ul className="grid gap-2">
            {users.map((u) => (
              <li
                key={u.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--ua-border)] p-3 text-sm"
              >
                <div>
                  <strong>{u.name}</strong> ({u.email}) — {u.role} ·{" "}
                  {u.active ? "Active" : "Disabled"}
                </div>
                <details className="w-full">
                  <summary>Edit {u.name}</summary>
                  <form
                    action="/dashboard/users/manage"
                    method="post"
                    className="grid gap-2"
                  >
                    <input type="hidden" name="intent" value="edit" />
                    <input type="hidden" name="id" value={u.id} />
                    <label>
                      Name{" "}
                      <input
                        name="name"
                        defaultValue={u.name}
                        maxLength={80}
                        required
                      />
                    </label>
                    <label>
                      Role{" "}
                      <select name="role" defaultValue={u.role}>
                        <option value="member">Member</option>
                        <option value="operator">Operator</option>
                      </select>
                    </label>
                    <label>
                      <input
                        name="active"
                        type="checkbox"
                        value="1"
                        defaultChecked={u.active}
                      />{" "}
                      Active
                    </label>
                    <ActionButton type="submit">Save user</ActionButton>
                  </form>
                </details>
                <div className="flex gap-2">
                  <form action="/dashboard/users/manage" method="post">
                    <input type="hidden" name="intent" value="toggle" />
                    <input type="hidden" name="id" value={u.id} />
                    <input
                      type="hidden"
                      name="active"
                      value={u.active ? "0" : "1"}
                    />
                    <ActionButton type="submit" secondary>
                      {u.active ? "Disable" : "Enable"}
                    </ActionButton>
                  </form>
                  <form action="/dashboard/users/manage" method="post">
                    <input type="hidden" name="intent" value="delete" />
                    <input type="hidden" name="id" value={u.id} />
                    <ActionButton type="submit" secondary>
                      Delete
                    </ActionButton>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </Page>
  );
}
