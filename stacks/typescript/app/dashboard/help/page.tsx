import { ActionButton, Page, Panel } from "../../../components/ui";
import { listHelpArticles } from "../../../lib/help-portal";
import { requireSession } from "../../../lib/session";

export default async function ManageHelpPage() {
  await requireSession("operator");
  const articles = await listHelpArticles(true);
  return (
    <Page title="Help portal" subtitle="Administration">
      <Panel title="New article">
        <form
          action="/dashboard/help/manage"
          method="post"
          className="grid gap-3"
        >
          <input type="hidden" name="intent" value="create" />
          <input
            name="title"
            type="text"
            placeholder="Article title"
            required
            className="rounded-xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-3 py-2 text-sm"
          />
          <input
            name="category"
            type="text"
            placeholder="Category (e.g. Getting Started)"
            className="rounded-xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-3 py-2 text-sm"
          />
          <textarea
            name="body"
            rows={4}
            placeholder="Article content"
            required
            className="rounded-xl border border-[var(--ua-border)] bg-[var(--ua-bg)] px-3 py-2 text-sm"
          />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="published" value="1" defaultChecked />
            Published
          </label>
          <ActionButton type="submit">Publish article</ActionButton>
        </form>
      </Panel>
      <Panel title={`Articles (${articles.length})`}>
        <ul className="grid gap-2">
          {articles.map((a) => (
            <li
              key={a.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--ua-border)] p-3 text-sm"
            >
              <div>
                <strong>{a.title}</strong> ({a.category}) —{" "}
                {a.published ? "Published" : "Draft"}
              </div>
              <details className="w-full">
                <summary>Edit {a.title}</summary>
                <form
                  action="/dashboard/help/manage"
                  method="post"
                  className="grid gap-2"
                >
                  <input type="hidden" name="intent" value="edit" />
                  <input type="hidden" name="id" value={a.id} />
                  <label>
                    Title{" "}
                    <input
                      name="title"
                      defaultValue={a.title}
                      maxLength={140}
                      required
                    />
                  </label>
                  <label>
                    Category{" "}
                    <input
                      name="category"
                      defaultValue={a.category}
                      maxLength={60}
                    />
                  </label>
                  <label>
                    Content{" "}
                    <textarea
                      name="body"
                      defaultValue={a.body}
                      maxLength={16000}
                      required
                    />
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      name="published"
                      value="1"
                      defaultChecked={a.published}
                    />{" "}
                    Published
                  </label>
                  <ActionButton type="submit">Save article</ActionButton>
                </form>
              </details>
              <form action="/dashboard/help/manage" method="post">
                <input type="hidden" name="intent" value="delete" />
                <input type="hidden" name="id" value={a.id} />
                <ActionButton type="submit" secondary>
                  Delete
                </ActionButton>
              </form>
            </li>
          ))}
        </ul>
      </Panel>
    </Page>
  );
}
