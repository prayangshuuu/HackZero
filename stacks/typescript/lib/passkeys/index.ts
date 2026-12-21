import "server-only";
import { randomUUID } from "node:crypto";
import {
  generateRegistrationOptions,
  generateAuthenticationOptions,
  verifyRegistrationResponse,
  verifyAuthenticationResponse,
  type RegistrationResponseJSON,
  type AuthenticationResponseJSON,
} from "@simplewebauthn/server";
import { accountsDb } from "../accounts";
import { withSchema } from "../database";

const ensurePasskeys = withSchema([
  `CREATE TABLE IF NOT EXISTS webauthn_credentials (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    name TEXT NOT NULL,
    credential_id TEXT UNIQUE NOT NULL,
    public_key TEXT NOT NULL,
    sign_count INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
  )`,
  `CREATE TABLE IF NOT EXISTS webauthn_challenges (
    challenge TEXT PRIMARY KEY,
    purpose TEXT NOT NULL,
    user_id TEXT NOT NULL,
    expires_at INTEGER NOT NULL
  )`,
]);

export async function activePasskeyAccount(id: string) {
  const db = await accountsDb();
  return (
    await db.execute({
      sql: "SELECT id, email FROM users WHERE id = ? AND active = 1",
      args: [id],
    })
  ).rows[0];
}

export async function listPasskeys(userId: string) {
  await accountsDb();
  const db = await ensurePasskeys();
  const result = await db.execute({
    sql: "SELECT id, name, credential_id, created_at FROM webauthn_credentials WHERE user_id = ? ORDER BY created_at DESC",
    args: [userId],
  });
  return result.rows.map((row) => ({
    id: String(row.id),
    name: String(row.name),
    credentialId: String(row.credential_id),
    createdAt: String(row.created_at),
  }));
}

async function saveChallenge(
  challenge: string,
  purpose: string,
  userId: string,
) {
  await accountsDb();
  const db = await ensurePasskeys();
  const now = Date.now();
  await db.batch(
    [
      {
        sql: "DELETE FROM webauthn_challenges WHERE expires_at <= ?",
        args: [now],
      },
      {
        sql: "INSERT INTO webauthn_challenges VALUES (?, ?, ?, ?)",
        args: [challenge, purpose, userId, now + 300_000],
      },
    ],
    "write",
  );
}

async function consumeChallenge(
  challenge: string,
  purpose: string,
  userId: string,
): Promise<boolean> {
  await accountsDb();
  const db = await ensurePasskeys();
  const result = await db.execute({
    sql: "DELETE FROM webauthn_challenges WHERE challenge = ? AND purpose = ? AND user_id = ? AND expires_at > ?",
    args: [challenge, purpose, userId, Date.now()],
  });
  return result.rowsAffected === 1;
}

export async function registrationOptions(userId: string, rpID: string) {
  const account = await activePasskeyAccount(userId);
  if (!account) return null;
  const keys = await listPasskeys(userId);
  const options = await generateRegistrationOptions({
    rpName: "HackZero",
    rpID,
    userID: new TextEncoder().encode(userId),
    userName: String(account.email),
    attestationType: "none",
    authenticatorSelection: {
      residentKey: "required",
      userVerification: "required",
    },
    excludeCredentials: keys.map((key) => ({ id: key.credentialId })),
  });
  await saveChallenge(options.challenge, "register", userId);
  return options;
}

export async function authenticationOptions(rpID: string) {
  const options = await generateAuthenticationOptions({
    rpID,
    userVerification: "required",
  });
  await saveChallenge(options.challenge, "authenticate", "");
  return options;
}

export async function finishPasskeyRegistration(input: {
  userId: string;
  name: string;
  response: RegistrationResponseJSON;
  challenge: string;
  origin: URL;
}): Promise<boolean> {
  if (
    !(await activePasskeyAccount(input.userId)) ||
    !(await consumeChallenge(input.challenge, "register", input.userId))
  )
    return false;
  const result = await verifyRegistrationResponse({
    response: input.response,
    expectedChallenge: input.challenge,
    expectedOrigin: input.origin.origin,
    expectedRPID: input.origin.hostname,
    requireUserVerification: true,
  });
  if (!result.verified || !result.registrationInfo) return false;
  const credential = result.registrationInfo.credential;
  const db = await ensurePasskeys();
  await db.execute({
    sql: `INSERT INTO webauthn_credentials
      (id, user_id, name, credential_id, public_key, sign_count, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [
      randomUUID(),
      input.userId,
      input.name.trim().slice(0, 80) || "Passkey",
      credential.id,
      Buffer.from(credential.publicKey).toString("base64url"),
      credential.counter,
      new Date().toISOString(),
    ],
  });
  return true;
}

export async function finishPasskeySignIn(
  response: AuthenticationResponseJSON,
  challenge: string,
  origin: URL,
): Promise<string | null> {
  if (!(await consumeChallenge(challenge, "authenticate", ""))) return null;
  const db = await ensurePasskeys();
  const row = (
    await db.execute({
      sql: `SELECT c.* FROM webauthn_credentials c JOIN users u ON c.user_id = u.id
          WHERE c.credential_id = ? AND u.active = 1`,
      args: [response.id],
    })
  ).rows[0];
  if (!row) return null;
  const counter = Number(row.sign_count);
  const result = await verifyAuthenticationResponse({
    response,
    expectedChallenge: challenge,
    expectedOrigin: origin.origin,
    expectedRPID: origin.hostname,
    requireUserVerification: true,
    credential: {
      id: String(row.credential_id),
      publicKey: Uint8Array.from(
        Buffer.from(String(row.public_key), "base64url"),
      ),
      counter,
    },
  });
  if (!result.verified) return null;
  const updated = await db.execute({
    sql: "UPDATE webauthn_credentials SET sign_count = ? WHERE id = ? AND sign_count = ?",
    args: [result.authenticationInfo.newCounter, String(row.id), counter],
  });
  return updated.rowsAffected === 1 ? String(row.user_id) : null;
}

export async function renamePasskey(
  id: string,
  userId: string,
  name: string,
): Promise<boolean> {
  const trimmed = name.trim().slice(0, 80);
  if (!trimmed) return false;
  const db = await ensurePasskeys();
  const res = await db.execute({
    sql: "UPDATE webauthn_credentials SET name = ? WHERE id = ? AND user_id = ?",
    args: [trimmed, id, userId],
  });
  return (res.rowsAffected ?? 0) > 0;
}

export async function deletePasskey(
  id: string,
  userId: string,
): Promise<boolean> {
  const db = await ensurePasskeys();
  const res = await db.execute({
    sql: "DELETE FROM webauthn_credentials WHERE id = ? AND user_id = ?",
    args: [id, userId],
  });
  return (res.rowsAffected ?? 0) > 0;
}
