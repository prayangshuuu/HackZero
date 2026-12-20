import { Page, Panel } from "../../../components/ui";
import { requireSession } from "../../../lib/session";
import { getUpdates } from "../../../lib/updates/data";
import { getWorkspace } from "../../../lib/workspace/data";

export default async function Analytics() {
  const { id } = await requireSession();
  const [{ projects }, { files, updates }] = await Promise.all([
    getWorkspace(id),
    getUpdates(id),
  ]);

  return (
    <Page title="Workspace analytics">
      <div className="grid gap-4 sm:grid-cols-3">
        <Panel title="Projects">
          <p className="text-3xl font-bold tabular-nums">{projects.length}</p>
        </Panel>
        <Panel title="Stored files">
          <p className="text-3xl font-bold tabular-nums">{files.length}</p>
        </Panel>
        <Panel title="Unread notifications">
          <p className="text-3xl font-bold tabular-nums">
            {updates.filter((update) => !update.seen).length}
          </p>
        </Panel>
      </div>
    </Page>
  );
}
