import { Page } from "../../../components/ui";
import { requireSession } from "../../../lib/session";
import { Inspector } from "./inspector";

export default async function FileTools() {
  await requireSession();
  return (
    <Page title="File tools">
      <Inspector />
    </Page>
  );
}
