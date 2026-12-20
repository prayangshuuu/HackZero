import { ActionButton, Page, Panel } from "../../../components/ui";
import { requireSession } from "../../../lib/session";
import { getUpdates } from "../../../lib/updates/data";
import { emailDeliveryEnabled } from "../../../lib/updates/email";

const action = "/dashboard/updates/manage";
const errors: Record<string, string> = {
  file: "Choose a file between 1 byte and 256 KiB.",
  limit:
    "Delete a file before adding another. This workspace supports 10 files.",
  message: "Enter a message of up to 500 characters.",
};

export default async function Updates({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const session = await requireSession();
  const { files, updates } = await getUpdates(session.id);
  const { error = "" } = await searchParams;
  return (
    <Page title="Files and notifications">
      {Object.hasOwn(errors, error) && (
        <p role="alert" className="text-rose-300">
          {errors[error]}
        </p>
      )}
      <Panel title="Private file storage">
        <form
          action={action}
          method="post"
          encType="multipart/form-data"
          className="flex flex-wrap items-end gap-3"
        >
          <label className="grid gap-1">
            File (up to 256 KiB)
            <input
              name="file"
              type="file"
              required
              className="max-w-full rounded border border-slate-600 p-2"
            />
          </label>
          <ActionButton name="intent" value="upload">
            Upload
          </ActionButton>
        </form>
        {files.length > 0 && (
          <ul className="space-y-2">
            {files.map((file) => (
              <li key={file.id} className="flex flex-wrap items-center gap-3">
                <a
                  href={`/dashboard/updates/files/${file.id}`}
                  className="break-all text-emerald-300 underline"
                >
                  {file.name}
                </a>
                <form action={action} method="post">
                  <input type="hidden" name="id" value={file.id} />
                  <ActionButton name="intent" value="delete" secondary>
                    Delete file
                  </ActionButton>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      <Panel title="Email">
        <form action={action} method="post" className="space-y-3">
          <label className="grid max-w-xl gap-1">
            Test message
            <textarea
              name="message"
              required
              maxLength={500}
              className="rounded border border-slate-600 p-2"
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <ActionButton name="intent" value="preview">
              Save preview
            </ActionButton>
            {session.role === "operator" && emailDeliveryEnabled() && (
              <ActionButton name="intent" value="deliver" secondary>
                Send to configured recipient
              </ActionButton>
            )}
          </div>
        </form>
      </Panel>
      <Panel title="Notifications">
        {updates.length ? (
          <>
            <ul className="space-y-2">
              {updates.map((item) => (
                <li key={item.id} className="break-words">
                  <strong>{item.kind}</strong> · {item.message}{" "}
                  {item.seen ? "(read)" : "(unread)"}
                </li>
              ))}
            </ul>
            {updates.some((item) => !item.seen) && (
              <form action={action} method="post">
                <ActionButton name="intent" value="mark-read" secondary>
                  Mark all read
                </ActionButton>
              </form>
            )}
          </>
        ) : (
          <p className="text-slate-300">No notifications yet.</p>
        )}
      </Panel>
    </Page>
  );
}
