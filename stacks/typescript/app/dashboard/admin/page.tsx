import { ActionLink, Page, Panel } from "../../../components/ui";
import { requireSession } from "../../../lib/session";

const adminLinks: readonly (readonly [href: string, label: string])[] = [
  ["/dashboard/settings", "System settings"],
  ["/dashboard/audit-logs", "Audit logs"],
  ["/dashboard/users", "User management"],
  ["/dashboard/help", "Help portal"],
  ["/dashboard/branding", "Branding"],
];

export default async function OperatorDashboard() {
  await requireSession("operator");
  return (
    <Page title="Admin dashboard">
      {adminLinks.length > 0 && (
        <Panel title="Administration">
          <nav aria-label="Administration" className="flex flex-wrap gap-3">
            {adminLinks.map(([href, label]) => (
              <ActionLink key={href} href={href} secondary>
                {label}
              </ActionLink>
            ))}
          </nav>
        </Panel>
      )}
      <ActionLink href="/dashboard" secondary>
        Dashboard
      </ActionLink>
    </Page>
  );
}
