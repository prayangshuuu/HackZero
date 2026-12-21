import { authenticateAccount } from "../../../../../lib/accounts";
import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "../../../../../lib/api";
import { requireApiUser } from "../../../../../lib/api-auth";
import {
  acceptsOperatorToken,
  issueSession,
  operatorEnabled,
  readSession,
  sessionConfigurationReady,
  sessionSeconds,
} from "../../../../../lib/session";

type TokenRequestBody = {
  intent?: unknown;
  token?: unknown;
  login?: unknown;
  password?: unknown;
};

export async function POST(request: Request) {
  if (!sessionConfigurationReady()) {
    return apiError(403, "demo_disabled", "Session signing is not configured.");
  }
  const body = await parseJsonBody<TokenRequestBody>(request);
  if (!body || typeof body.intent !== "string") {
    return apiError(400, "invalid_request", "A valid intent is required.");
  }
  if (body.intent === "password") {
    if (typeof body.login !== "string" || typeof body.password !== "string") {
      return apiError(400, "invalid_request", "Enter an email and password.");
    }
    const account = await authenticateAccount(body.login, body.password);
    if (!account)
      return apiError(
        401,
        "invalid_credentials",
        "The email or password was not accepted.",
      );
    return NextResponse.json(
      {
        token: await issueSession(account.role, account.id),
        tokenType: "Bearer",
        expiresAt: new Date(Date.now() + sessionSeconds * 1000).toISOString(),
        user: {
          id: account.id,
          name: account.name,
          role: account.role === "operator" ? "admin" : "user",
        },
      },
      { status: 201 },
    );
  }
  if (body.intent === "demo") {
    const jwt = await issueSession("member");
    const issued = await readSession(jwt);
    const expiresAt = new Date(
      Date.now() + sessionSeconds * 1000,
    ).toISOString();
    return NextResponse.json(
      {
        token: jwt,
        tokenType: "Bearer",
        expiresAt,
        user: {
          id: issued?.id ?? "demo",
          name: "Demo Member",
          role: "user",
        },
      },
      { status: 201 },
    );
  }
  if (body.intent === "operator") {
    if (!operatorEnabled()) {
      return apiError(403, "demo_disabled", "Operator access is disabled.");
    }
    if (typeof body.token !== "string" || !acceptsOperatorToken(body.token)) {
      return apiError(
        401,
        "invalid_credentials",
        "The operator token was not accepted.",
      );
    }
    const jwt = await issueSession("operator");
    const expiresAt = new Date(
      Date.now() + sessionSeconds * 1000,
    ).toISOString();
    return NextResponse.json(
      {
        token: jwt,
        tokenType: "Bearer",
        expiresAt,
        user: { id: "operator", name: "Operator", role: "admin" },
      },
      { status: 201 },
    );
  }
  return apiError(400, "invalid_request", "Unsupported token intent.");
}

export async function DELETE(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  return new NextResponse(null, { status: 204 });
}
