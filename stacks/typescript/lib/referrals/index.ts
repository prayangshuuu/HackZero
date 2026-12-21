import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { withSchema } from "../database";

const ensureReferrals = withSchema([
  `CREATE TABLE IF NOT EXISTS referral_codes (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    code TEXT UNIQUE NOT NULL,
    label TEXT NOT NULL,
    uses INTEGER NOT NULL DEFAULT 0,
    revoked_at TEXT,
    created_at TEXT NOT NULL
  )`,
]);

export interface ReferralCode {
  id: string;
  userId: string;
  code: string;
  label: string;
  uses: number;
  revokedAt: string | null;
  createdAt: string;
}

function rowToReferral(row: Record<string, unknown>): ReferralCode {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    code: String(row.code),
    label: String(row.label),
    uses: Number(row.uses),
    revokedAt: row.revoked_at ? String(row.revoked_at) : null,
    createdAt: String(row.created_at),
  };
}

export async function listReferralCodes(
  userId: string,
): Promise<ReferralCode[]> {
  const db = await ensureReferrals();
  const res = await db.execute({
    sql: "SELECT * FROM referral_codes WHERE user_id = ? ORDER BY created_at DESC LIMIT 50",
    args: [userId],
  });
  return res.rows.map((r) => rowToReferral(r as Record<string, unknown>));
}

export async function createReferralCode(input: {
  userId: string;
  label: string;
}): Promise<ReferralCode> {
  const label = (input.label || "Invite").trim().slice(0, 80) || "Invite";
  const id = randomUUID();
  const code = randomBytes(5).toString("hex").toUpperCase();
  const createdAt = new Date().toISOString();
  const db = await ensureReferrals();
  await db.execute({
    sql: `INSERT INTO referral_codes (id, user_id, code, label, uses, created_at)
          VALUES (?, ?, ?, ?, 0, ?)`,
    args: [id, input.userId, code, label, createdAt],
  });
  return {
    id,
    userId: input.userId,
    code,
    label,
    uses: 0,
    revokedAt: null,
    createdAt,
  };
}

export async function revokeReferralCode(
  id: string,
  userId: string,
): Promise<boolean> {
  const db = await ensureReferrals();
  const res = await db.execute({
    sql: "UPDATE referral_codes SET revoked_at = ? WHERE id = ? AND user_id = ? AND revoked_at IS NULL",
    args: [new Date().toISOString(), id, userId],
  });
  return (res.rowsAffected ?? 0) > 0;
}

export async function recordReferralUse(code: string): Promise<boolean> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return false;
  const db = await ensureReferrals();
  const res = await db.execute({
    sql: "UPDATE referral_codes SET uses = uses + 1 WHERE code = ? AND revoked_at IS NULL",
    args: [normalized],
  });
  return (res.rowsAffected ?? 0) > 0;
}

export async function renameReferralCode(
  id: string,
  userId: string,
  value: string,
): Promise<void> {
  const label = value.trim().slice(0, 80);
  if (!label) return;
  const db = await ensureReferrals();
  await db.execute({
    sql: "UPDATE referral_codes SET label = ? WHERE id = ? AND user_id = ? AND revoked_at IS NULL",
    args: [label, id, userId],
  });
}
