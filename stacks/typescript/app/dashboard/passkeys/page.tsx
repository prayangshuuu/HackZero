import Script from "next/script";
import { ActionButton, Page, Panel } from "../../../components/ui";
import { listPasskeys } from "../../../lib/passkeys";
import { requireSession } from "../../../lib/session";

export default async function PasskeysPage() {
  const session = await requireSession();
  const passkeys = await listPasskeys(session.id);
  return (
    <Page title="Passkeys" subtitle="Security">
      <Panel title="Register passkey">
        <form id="passkey-register-form" className="flex flex-wrap gap-3">
          <input
            id="passkey-name"
            type="text"
            defaultValue="My device"
            maxLength={80}
            className="rounded-xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-3 py-2 text-sm"
          />
          <ActionButton type="submit">Add passkey</ActionButton>
        </form>
        <p id="passkey-status" role="status" className="mt-2 text-sm" />
      </Panel>
      <Panel title={`Your passkeys (${passkeys.length})`}>
        {passkeys.length === 0 ? (
          <p className="text-sm opacity-75">No passkeys registered yet.</p>
        ) : (
          <ul className="grid gap-2">
            {passkeys.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--ua-border)] p-3 text-sm"
              >
                <strong>{p.name}</strong>
                <div className="flex gap-2">
                  <form action="/dashboard/passkeys/manage" method="post">
                    <input type="hidden" name="intent" value="rename" />
                    <input type="hidden" name="id" value={p.id} />
                    <input
                      name="name"
                      type="text"
                      defaultValue={p.name}
                      className="mr-2 rounded-xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-2 py-1 text-sm"
                    />
                    <ActionButton type="submit" secondary>
                      Rename
                    </ActionButton>
                  </form>
                  <form action="/dashboard/passkeys/manage" method="post">
                    <input type="hidden" name="intent" value="delete" />
                    <input type="hidden" name="id" value={p.id} />
                    <ActionButton type="submit" secondary>
                      Remove
                    </ActionButton>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Script src="/passkeys.js" strategy="afterInteractive" />
    </Page>
  );
}
