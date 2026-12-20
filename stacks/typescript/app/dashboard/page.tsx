import { ActionButton, ActionLink, Page } from "../../components/ui";
import { requireSession } from "../../lib/session";

export default async function Dashboard() {
  const session = await requireSession();
  return (
    <Page title="Dashboard">
      <p>
        {session.role === "member" ? "Demo workspace" : "Operator workspace"}
      </p>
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
