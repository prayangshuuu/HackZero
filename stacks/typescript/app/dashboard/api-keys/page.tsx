import { ActionButton, Page, Panel } from "../../../components/ui";
import { listApiKeys } from "../../../lib/api-keys";
import { requireSession } from "../../../lib/session";

export default async function ApiKeysPage() {
  const session = await requireSession();
  const keys = await listApiKeys(session.id);
  return (
    <Page title="API keys" subtitle="Developer access">
      <Panel title="Create API key">
        <form
          action="/dashboard/api-keys/manage"
          method="post"
          className="grid gap-3 sm:grid-cols-3"
        >
          <input type="hidden" name="intent" value="create" />
          <input
            name="name"
            type="text"
            placeholder="Key label"
            required
            className="rounded-xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-3 py-2 text-sm"
          />
          <select name="scopes" aria-label="Permissions">
            <option value="read">Read</option>
            <option value="read,write">Read and write</option>
          </select>
          <ActionButton type="submit">Issue key</ActionButton>
        </form>
      </Panel>
      <Panel title={`Your keys (${keys.length})`}>
        {keys.length === 0 ? (
          <p className="text-sm opacity-75">No API keys created yet.</p>
        ) : (
          <ul className="grid gap-2">
            {keys.map((k) => (
              <li
                key={k.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--ua-border)] p-3 text-sm"
              >
                <div>
                  <strong>{k.name}</strong> · <code>{k.prefix}…</code> ·{" "}
                  {k.scopes} {k.revokedAt ? "(Revoked)" : "(Active)"}
                </div>
                {!k.revokedAt && (
                  <div className="flex flex-wrap gap-2">
                    <form action="/dashboard/api-keys/manage" method="post">
                      <input type="hidden" name="intent" value="rename" />
                      <input type="hidden" name="id" value={k.id} />
                      <input
                        name="name"
                        aria-label="Key label"
                        defaultValue={k.name}
                        required
                        maxLength={80}
                      />
                      <ActionButton type="submit" secondary>
                        Rename
                      </ActionButton>
                    </form>
                    <form action="/dashboard/api-keys/manage" method="post">
                      <input type="hidden" name="intent" value="revoke" />
                      <input type="hidden" name="id" value={k.id} />
                      <ActionButton type="submit" secondary>
                        Revoke
                      </ActionButton>
                    </form>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </Page>
  );
}
