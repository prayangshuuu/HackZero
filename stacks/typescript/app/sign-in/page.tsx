import { ActionButton, Page } from "../../components/ui";
import { connection } from "next/server";
import { operatorEnabled, sessionConfigurationReady } from "../../lib/session";

export default async function SignIn({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await connection();
  const { error } = await searchParams;
  if (!sessionConfigurationReady()) {
    return (
      <Page title="Sign in">
        <p>
          Workspace sign-in is unavailable until the host configures sessions.
        </p>
      </Page>
    );
  }
  return (
    <Page title="Sign in">
      <p>Start a private demo workspace without an account.</p>
      <form action="/auth/session" method="post">
        <ActionButton name="intent" value="demo">
          Continue with demo
        </ActionButton>
      </form>
      {operatorEnabled() && (
        <form
          action="/auth/session"
          method="post"
          className="max-w-md space-y-3"
        >
          <label htmlFor="operator-token" className="block">
            Operator access token
          </label>
          <input
            id="operator-token"
            name="token"
            type="password"
            autoComplete="current-password"
            required
            maxLength={512}
            className="block w-full rounded-lg border border-slate-600 px-3 py-2"
          />
          {error === "credentials" && (
            <p role="alert">The operator token was not accepted.</p>
          )}
          <ActionButton name="intent" value="operator" secondary>
            Sign in as operator
          </ActionButton>
        </form>
      )}
    </Page>
  );
}
