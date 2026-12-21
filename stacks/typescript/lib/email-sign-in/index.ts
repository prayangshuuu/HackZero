import "server-only";
import {
  createHash,
  randomInt,
  randomUUID,
  timingSafeEqual,
} from "node:crypto";
import { withSchema } from "../database";

const ensureEmailCodes = withSchema([
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'member',
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS email_sign_in_codes (
    email TEXT PRIMARY KEY,
    challenge TEXT NOT NULL,
    code_hash TEXT NOT NULL,
    expires_at TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0
  )`,
]);

function hashCode(challenge: string, code: string): string {
  return createHash("sha256").update(`${challenge}:${code}`).digest("hex");
}

export async function issueEmailSignInCode(emailInput: string): Promise<{
  challenge: string;
  code: string | null;
}> {
  const email = emailInput.trim().toLowerCase();
  const challenge = randomUUID();
  const db = await ensureEmailCodes();
  const user = await db.execute({
    sql: "SELECT id, active FROM users WHERE email = ? LIMIT 1",
    args: [email],
  });
  if (user.rows.length === 0 || Number(user.rows[0]?.active) !== 1) {
    return { challenge, code: null };
  }
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const expiresAt = new Date(Date.now() + 10 * 60_000).toISOString();
  const issued = await db.execute({
    sql: `INSERT INTO email_sign_in_codes (email, challenge, code_hash, expires_at, attempts)
          VALUES (?, ?, ?, ?, 0)
          ON CONFLICT(email) DO UPDATE SET
            challenge = excluded.challenge,
            code_hash = excluded.code_hash,
            expires_at = excluded.expires_at,
            attempts = 0
          WHERE email_sign_in_codes.expires_at <= ?`,
    args: [
      email,
      challenge,
      hashCode(challenge, code),
      expiresAt,
      new Date(Date.now() + 9 * 60_000).toISOString(),
    ],
  });
  return { challenge, code: issued.rowsAffected === 1 ? code : null };
}

export async function verifyEmailSignInCode(
  emailInput: string,
  challenge: string,
  code: string,
): Promise<{ ok: true; userId: string } | { ok: false }> {
  const email = emailInput.trim().toLowerCase();
  if (!/^\d{6}$/.test(code) || !challenge) return { ok: false };
  const db = await ensureEmailCodes();
  const now = new Date().toISOString();
  const inc = await db.execute({
    sql: `UPDATE email_sign_in_codes SET attempts = attempts + 1
          WHERE email = ? AND challenge = ? AND expires_at > ? AND attempts < 5`,
    args: [email, challenge, now],
  });
  if ((inc.rowsAffected ?? 0) !== 1) return { ok: false };
  const res = await db.execute({
    sql: "SELECT code_hash FROM email_sign_in_codes WHERE email = ? AND challenge = ? LIMIT 1",
    args: [email, challenge],
  });
  const stored = res.rows[0]?.code_hash;
  if (typeof stored !== "string") return { ok: false };
  const actual = Buffer.from(hashCode(challenge, code), "hex");
  const expected = Buffer.from(stored, "hex");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return { ok: false };
  }
  const userRes = await db.execute({
    sql: "SELECT id FROM users WHERE email = ? AND active = 1 LIMIT 1",
    args: [email],
  });
  const userId = userRes.rows[0]?.id;
  if (typeof userId !== "string") return { ok: false };
  const consumed = await db.execute({
    sql: "DELETE FROM email_sign_in_codes WHERE email = ? AND challenge = ? AND expires_at > ?",
    args: [email, challenge, now],
  });
  return consumed.rowsAffected === 1 ? { ok: true, userId } : { ok: false };
}
