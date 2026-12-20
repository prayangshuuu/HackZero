import { Page } from "../../../components/ui";
import { providerEnabled } from "../../../lib/ai/provider";
import { requireSession } from "../../../lib/session";
import { ChatForm } from "./chat-form";

export default async function Chat() {
  const session = await requireSession();
  return (
    <Page title="Workspace chat">
      <p className="text-slate-300">
        Ask about planning, testing, or presenting a project. Local mode uses
        built-in guidance.
      </p>
      <ChatForm
        providerAvailable={session.role === "operator" && providerEnabled()}
      />
    </Page>
  );
}
