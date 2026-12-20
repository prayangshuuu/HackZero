import { ActionLink, Page, Panel } from "../../../components/ui";
import { requireSession } from "../../../lib/session";

export default async function OperatorDashboard() {
  await requireSession("operator");
  return (
    <Page
      title="Operator dashboard"
      subtitle="Administration controls limited to the configured operator."
    >
      <div className="grid gap-6 md:grid-cols-2">
        <Panel title="Administration">
          <p className="text-sm opacity-80">
            Access is limited to the configured operator.
          </p>
        </Panel>
        <Panel title="Workspace">
          <p className="text-sm opacity-80">
            Return to the standard member workspace and installed starter kits.
          </p>
          <ActionLink href="/dashboard" secondary>
            Dashboard
          </ActionLink>
        </Panel>
      </div>
    </Page>
  );
}
