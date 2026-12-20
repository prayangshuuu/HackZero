import { ActionLink, Page } from "../../../components/ui";
import { getAiConfig, listAiDocuments } from "../../../lib/ai/rag";
import { requireSession } from "../../../lib/session";
import { AiWorkbench } from "./ai-workbench";

export default async function AiPage() {
  const session = await requireSession();
  const [config, documents] = await Promise.all([
    getAiConfig(session.id),
    listAiDocuments(session.id),
  ]);
  return (
    <Page title="AI RAG & Provider">
      <ActionLink href="/dashboard" secondary>
        Back to dashboard
      </ActionLink>
      <AiWorkbench initialConfig={config} initialDocuments={documents} />
    </Page>
  );
}
