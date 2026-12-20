import { ActionButton, Page, Panel } from "../../../components/ui";
import { getDisplayName } from "../../../lib/profile";
import { requireSession } from "../../../lib/session";

export default async function Profile({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireSession();
  const displayName = await getDisplayName(session.id);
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
    </Page>
  );
}
