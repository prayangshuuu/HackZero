import { ActionButton, ActionLink, Page, Panel } from "../../../components/ui";
import {
  BILLING_PLANS,
  getSubscription,
  listInvoices,
} from "../../../lib/billing";
import { requireSession } from "../../../lib/session";

export default async function BillingPage() {
  const session = await requireSession();
  const [subscription, invoices] = await Promise.all([
    getSubscription(session.id),
    listInvoices(session.id),
  ]);

  return (
    <Page title="Billing & Plans">
      <ActionLink href="/dashboard" secondary>
        Back to dashboard
      </ActionLink>

      <Panel title="Current Subscription">
        <p className="text-sm opacity-80">
          Plan: <strong>{subscription.planName}</strong> ({subscription.status})
          | Mode: <strong>{subscription.mode}</strong>
        </p>
      </Panel>

      <Panel title="Available Plans">
        <div className="grid gap-4 md:grid-cols-3">
          {BILLING_PLANS.map((plan) => {
            const current = plan.id === subscription.planId;
            return (
              <div
                key={plan.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--ua-border)] p-4"
              >
                <div className="space-y-2">
                  <h3 className="text-base font-bold">{plan.name}</h3>
                  <p className="text-2xl font-bold">
                    ${(plan.priceCents / 100).toFixed(0)}
                    <span className="text-xs font-normal opacity-75">/mo</span>
                  </p>
                  <ul className="list-disc space-y-1 pl-4 text-xs opacity-80">
                    {plan.features.map((feat) => (
                      <li key={feat}>{feat}</li>
                    ))}
                  </ul>
                </div>
                <form action="/dashboard/billing/manage" method="post">
                  <input type="hidden" name="planId" value={plan.id} />
                  <ActionButton
                    type="submit"
                    secondary={current}
                    disabled={current}
                  >
                    {current ? "Current plan" : `Select ${plan.name}`}
                  </ActionButton>
                </form>
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel title="Invoice History">
        {invoices.length === 0 ? (
          <p className="text-sm opacity-75">No invoices yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--ua-border)]">
                  <th className="py-2 pr-4">Invoice #</th>
                  <th className="py-2 pr-4">Plan</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Issued</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr
                    key={inv.id}
                    className="border-b border-[var(--ua-border)]/50"
                  >
                    <td className="py-2 pr-4 font-mono font-semibold">
                      {inv.invoiceNumber}
                    </td>
                    <td className="py-2 pr-4">{inv.planName}</td>
                    <td className="py-2 pr-4">
                      {inv.currency} {(inv.amountCents / 100).toFixed(2)}
                    </td>
                    <td className="py-2 pr-4 uppercase">{inv.status}</td>
                    <td className="py-2">{inv.issuedAt.slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </Page>
  );
}
