import { ActionButton, ActionLink, Page } from "../../components/ui";
import { requireSession } from "../../lib/session";

export default async function Dashboard() {
  const session = await requireSession();
  return (
    <Page title="Dashboard">
      <p>
        {session.role === "member" ? "Demo workspace" : "Operator workspace"}
      </p>
      <ActionLink href="/dashboard/workspace">Open workspace</ActionLink>
      <ActionLink href="/dashboard/updates" secondary>
        Files and notifications
      </ActionLink>
      <ActionLink href="/dashboard/chat" secondary>
        Workspace chat
      </ActionLink>
      {session.role === "operator" && (
        <ActionLink href="/dashboard/admin">Operator dashboard</ActionLink>
      )}
      <form action="/auth/session" method="post">
        <ActionButton name="intent" value="sign-out" secondary>
          Sign out
        </ActionButton>
      </form>
    </Page>
  );
}
