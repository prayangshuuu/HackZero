import { ActionLink, Page } from "../../../components/ui";
import { requireSession } from "../../../lib/session";

export default async function OperatorDashboard() {
  await requireSession("operator");
  return (
    <Page title="Operator dashboard">
      <ActionLink href="/dashboard" secondary>
        Dashboard
      </ActionLink>
      <p>Access is limited to the configured operator.</p>
    </Page>
  );
}
