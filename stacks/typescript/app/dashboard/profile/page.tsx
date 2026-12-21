import { ActionButton, Page, Panel } from "../../../components/ui";
import { activeAccount } from "../../../lib/accounts";
import { getDisplayName } from "../../../lib/profile";
import { requireSession } from "../../../lib/session";

export default async function Profile({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireSession();
  const displayName = await getDisplayName(session.id);
  const account = await activeAccount(session.id);
  const { error } = await searchParams;

  return (
    <Page title="Account profile">
      {error === "name" && (
        <p role="alert" className="text-rose-300">
          Enter a display name of up to 60 characters.
        </p>
      )}
      <Panel title="Profile">
        <form
          action="/dashboard/profile/manage"
          method="post"
          className="flex flex-wrap items-end gap-3"
        >
          <label className="grid gap-1">
            Display name
            <input
              className="min-w-0 rounded-lg border border-slate-600 bg-slate-950 px-3 py-2"
              name="name"
              defaultValue={displayName}
              maxLength={60}
              required
            />
          </label>
          <ActionButton>Save profile</ActionButton>
        </form>
      </Panel>
      {account && (
        <Panel title="Security settings">
          {error === "password" && (
            <p role="alert">
              Check the current password and new password confirmation.
            </p>
          )}
          <form
            action="/dashboard/profile/manage"
            method="post"
            className="grid gap-2"
          >
            <input type="hidden" name="intent" value="password" />
            <label>
              Current password{" "}
              <input
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                maxLength={128}
                required
              />
            </label>
            <label>
              New password{" "}
              <input
                name="newPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
              />
            </label>
            <label>
              Confirm password{" "}
              <input
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
              />
            </label>
            <ActionButton type="submit">Change password</ActionButton>
          </form>
          {account.role === "member" && (
            <form
              action="/dashboard/profile/manage"
              method="post"
              className="grid gap-2"
            >
              <input type="hidden" name="intent" value="delete" />
              <label>
                Current password{" "}
                <input
                  name="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  maxLength={128}
                  required
                />
              </label>
              <label>
                <input type="checkbox" name="confirmed" value="1" required />{" "}
                Permanently delete my account
              </label>
              <ActionButton type="submit" secondary>
                Delete account
              </ActionButton>
            </form>
          )}
        </Panel>
      )}
    </Page>
  );
}
