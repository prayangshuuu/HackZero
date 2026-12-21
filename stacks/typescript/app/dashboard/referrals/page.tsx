import { ActionButton, Page, Panel } from "../../../components/ui";
import { listReferralCodes } from "../../../lib/referrals";
import { requireSession } from "../../../lib/session";

export default async function ReferralsPage() {
  const session = await requireSession();
  const codes = await listReferralCodes(session.id);
  return (
    <Page title="Referrals" subtitle="Invite links">
      <Panel title="Create referral link">
        <form
          action="/dashboard/referrals/manage"
          method="post"
          className="flex flex-wrap gap-3"
        >
          <input type="hidden" name="intent" value="create" />
          <input
            name="label"
            type="text"
            placeholder="Campaign label"
            required
            className="rounded-xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-3 py-2 text-sm"
          />
          <ActionButton type="submit">Create link</ActionButton>
        </form>
      </Panel>
      <Panel title={`Your referral links (${codes.length})`}>
        {codes.length === 0 ? (
          <p className="text-sm opacity-75">No referral links created yet.</p>
        ) : (
          <ul className="grid gap-2">
            {codes.map((c) => (
              <li
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--ua-border)] p-3 text-sm"
              >
                <div>
                  <strong>{c.label}</strong> · <code>{`/r/${c.code}`}</code> ·{" "}
                  {c.uses} uses {c.revokedAt ? "(Revoked)" : "(Active)"}
                </div>
                {!c.revokedAt && (
                  <div className="flex flex-wrap gap-2">
                    <form action="/dashboard/referrals/manage" method="post">
                      <input type="hidden" name="intent" value="rename" />
                      <input type="hidden" name="id" value={c.id} />
                      <input
                        name="label"
                        aria-label="Referral label"
                        defaultValue={c.label}
                        maxLength={80}
                        required
                      />
                      <ActionButton type="submit" secondary>
                        Rename
                      </ActionButton>
                    </form>
                    <form action="/dashboard/referrals/manage" method="post">
                      <input type="hidden" name="intent" value="revoke" />
                      <input type="hidden" name="id" value={c.id} />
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
