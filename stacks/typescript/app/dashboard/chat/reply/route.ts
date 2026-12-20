import { hasFormBody, isSameOrigin } from "../../../../lib/form-request";
import { getSession } from "../../../../lib/session";
import { claimProviderRequest } from "../../../../lib/ai/limit";
import {
  configuredReply,
  localReply,
  providerEnabled,
  type ChatTurn,
} from "../../../../lib/ai/provider";

const headers = { "Cache-Control": "no-store" };

function error(status: number, message: string) {
  return Response.json({ error: message }, { status, headers });
}

function isTurn(value: unknown): value is ChatTurn {
  if (!value || typeof value !== "object") return false;
  const { role, content } = value as Partial<ChatTurn>;
  return (
    (role === "user" || role === "assistant") &&
    typeof content === "string" &&
    content.trim().length > 0 &&
    content.length <= 1000
  );
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return error(403, "Submit from this workspace.");
  const session = await getSession();
  if (!session) return error(401, "Sign in to continue.");
  if (!hasFormBody(request, "application/json", 32768)) {
    return error(400, "The message is too large or invalid.");
  }
  const payload = await request.json().catch(() => null);
  const turns: unknown = payload?.turns;
  const mode: unknown = payload?.mode;
  if (
    !Array.isArray(turns) ||
    !turns.length ||
    turns.length > 7 ||
    !turns.every(isTurn) ||
    turns.at(-1)?.role !== "user" ||
    (mode !== "local" && mode !== "provider")
  )
    return error(400, "Enter a valid message of up to 1,000 characters.");

  const input = turns.map(({ role, content }) => ({ role, content }));
  if (mode === "local") {
    return Response.json({ reply: localReply(input), mode }, { headers });
  }
  if (session.role !== "operator" || !providerEnabled()) {
    return error(403, "Provider chat is unavailable for this session.");
  }
  try {
    if (!(await claimProviderRequest()))
      return error(429, "The daily provider limit has been reached.");
    return Response.json(
      { reply: await configuredReply(input), mode },
      { headers },
    );
  } catch {
    return error(
      502,
      "The provider did not return a reply. You can switch to local mode.",
    );
  }
}
