import "server-only";
import { withSchema } from "../database";

const ensureBranding = withSchema([
  `CREATE TABLE IF NOT EXISTS platform_branding (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    brand_name TEXT NOT NULL,
    tagline TEXT NOT NULL,
    accent_color TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
]);

export interface PlatformBranding {
  brandName: string;
  tagline: string;
  accentColor: string;
  updatedAt: string;
}

const DEFAULTS: Omit<PlatformBranding, "updatedAt"> = {
  brandName: "HackZero",
  tagline: "Ship any MVP from one modular boilerplate.",
  accentColor: "#FF7F50",
};

export async function getBranding(): Promise<PlatformBranding> {
  const db = await ensureBranding();
  const res = await db.execute(
    "SELECT brand_name, tagline, accent_color, updated_at FROM platform_branding WHERE id = 1 LIMIT 1",
  );
  const row = res.rows[0] as Record<string, unknown> | undefined;
  if (!row) {
    return { ...DEFAULTS, updatedAt: new Date(0).toISOString() };
  }
  return {
    brandName: String(row.brand_name),
    tagline: String(row.tagline),
    accentColor: /^#[0-9a-fA-F]{6}$/.test(String(row.accent_color))
      ? String(row.accent_color)
      : DEFAULTS.accentColor,
    updatedAt: String(row.updated_at),
  };
}

export async function updateBranding(patch: {
  brandName?: string;
  tagline?: string;
  accentColor?: string;
}): Promise<PlatformBranding> {
  const current = await getBranding();
  const brandName =
    patch.brandName !== undefined
      ? patch.brandName.trim().slice(0, 60) || DEFAULTS.brandName
      : current.brandName;
  const tagline =
    patch.tagline !== undefined
      ? patch.tagline.trim().slice(0, 140) || DEFAULTS.tagline
      : current.tagline;
  const rawColor = patch.accentColor?.trim() ?? current.accentColor;
  const accentColor = /^#[0-9a-fA-F]{6}$/.test(rawColor)
    ? rawColor
    : current.accentColor;
  const updatedAt = new Date().toISOString();
  const db = await ensureBranding();
  await db.execute({
    sql: `INSERT INTO platform_branding (id, brand_name, tagline, accent_color, updated_at)
          VALUES (1, ?, ?, ?, ?)
          ON CONFLICT(id) DO UPDATE SET
            brand_name = excluded.brand_name,
            tagline = excluded.tagline,
            accent_color = excluded.accent_color,
            updated_at = excluded.updated_at`,
    args: [brandName, tagline, accentColor, updatedAt],
  });
  return { brandName, tagline, accentColor, updatedAt };
}

export async function resetBranding(): Promise<PlatformBranding> {
  const db = await ensureBranding();
  await db.execute("DELETE FROM platform_branding WHERE id = 1");
  return getBranding();
}
