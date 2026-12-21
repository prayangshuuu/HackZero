import "server-only";
import {
  createHash,
  randomBytes,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { activeAccount } from "./accounts";

const local = globalThis as typeof globalThis & { hackzeroLocalKey?: Buffer };
const issuer = "hackzero";
const audience = "hackzero-dashboard";
export const sessionCookie = "hackzero_session";
export const sessionSeconds = 30 * 60;

type Session = { id: string; role: "member" | "operator"; name?: string };

export function sessionConfigurationReady() {
  const key = process.env.HACKZERO_SESSION_KEY;
  return key ? Buffer.byteLength(key) >= 32 : process.env.VERCEL !== "1";
}

function sessionKey() {
  const key = process.env.HACKZERO_SESSION_KEY;
  if (!sessionConfigurationReady()) {
    throw new Error("HACKZERO_SESSION_KEY must be at least 32 bytes");
  }
  return key ? Buffer.from(key) : (local.hackzeroLocalKey ??= randomBytes(32));
}

export function operatorEnabled() {
  return Boolean(
    process.env.HACKZERO_SESSION_KEY &&
    (process.env.HACKZERO_OPERATOR_TOKEN?.length ?? 0) >= 32,
  );
}

export function acceptsOperatorToken(token: string) {
  if (!operatorEnabled() || !token || token.length > 512) return false;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(
    digest(token),
    digest(process.env.HACKZERO_OPERATOR_TOKEN!),
  );
}

export async function issueSession(role: Session["role"], subject?: string) {
  const id = subject ?? (role === "operator" ? "operator" : randomUUID());
  const account = subject ? await activeAccount(subject) : null;
  if (subject && !account) throw new Error("Account unavailable.");
  return new SignJWT({
    role,
    account: subject !== undefined,
    version: account?.version ?? 0,
  })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(issuer)
    .setAudience(audience)
    .setSubject(id)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + sessionSeconds)
    .sign(sessionKey());
}

export async function readSession(token?: string): Promise<Session | null> {
  if (!token || !sessionConfigurationReady()) return null;
  const key = sessionKey();
  try {
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"],
      issuer,
      audience,
      requiredClaims: ["sub", "iat", "exp"],
    });
    if (!payload.sub) return null;
    if (payload.account === true) {
      const account = await activeAccount(payload.sub);
      if (!account || (payload.version ?? 0) !== account.version) return null;
      return { id: payload.sub, role: account.role, name: account.name };
    }
    if (payload.role === "member") return { id: payload.sub, role: "member" };
    if (
      payload.role === "operator" &&
      payload.sub === "operator" &&
      operatorEnabled()
    ) {
      return { id: payload.sub, role: "operator" };
    }
  } catch {
    return null;
  }
  return null;
}

export async function getSession() {
  return readSession((await cookies()).get(sessionCookie)?.value);
}

export async function requireSession(role?: Session["role"]) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (role && session.role !== role) notFound();
  return session;
}
