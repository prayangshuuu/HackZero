import "server-only";
import { randomUUID } from "node:crypto";
import { withSchema } from "../database";

export interface SystemSettings {
  appName: string;
  tagline: string;
  primaryColor: string;
  supportEmail: string;
  maintenanceMode: boolean;
  allowDemoAccess: boolean;
  integrations: {
    webhooksEnabled: boolean;
    webhookUrl: string;
    emailNotifications: boolean;
    aiAssistantEnabled: boolean;
  };
  updatedAt: string;
}

export interface SystemSettingsUpdate {
  appName?: string;
  tagline?: string;
  primaryColor?: string;
  supportEmail?: string;
  maintenanceMode?: boolean;
  allowDemoAccess?: boolean;
  integrations?: {
    webhooksEnabled?: boolean;
    webhookUrl?: string;
    emailNotifications?: boolean;
    aiAssistantEnabled?: boolean;
  };
}

const defaults = {
  appName: "HackZero",
  tagline: "Hackathon starter kit",
  primaryColor: "#0f172a",
  supportEmail: "support@hackzero.local",
  maintenanceMode: false,
  allowDemoAccess: true,
  integrations: {
    webhooksEnabled: false,
    webhookUrl: "",
    emailNotifications: true,
    aiAssistantEnabled: true,
  },
};

const ensureSettingsSchema = withSchema([
  `CREATE TABLE IF NOT EXISTS system_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    app_name TEXT NOT NULL,
    tagline TEXT NOT NULL,
    primary_color TEXT NOT NULL,
    support_email TEXT NOT NULL,
    maintenance_mode INTEGER NOT NULL DEFAULT 0,
    allow_demo_access INTEGER NOT NULL DEFAULT 1,
    webhooks_enabled INTEGER NOT NULL DEFAULT 0,
    webhook_url TEXT NOT NULL DEFAULT '',
    email_notifications INTEGER NOT NULL DEFAULT 1,
    ai_assistant_enabled INTEGER NOT NULL DEFAULT 1,
    updated_at TEXT NOT NULL
  )`,
]);

function mapRow(row: Record<string, unknown>): SystemSettings {
  return {
    appName: String(row.app_name),
    tagline: String(row.tagline),
    primaryColor: String(row.primary_color),
    supportEmail: String(row.support_email),
    maintenanceMode: Boolean(row.maintenance_mode),
    allowDemoAccess: Boolean(row.allow_demo_access),
    integrations: {
      webhooksEnabled: Boolean(row.webhooks_enabled),
      webhookUrl: String(row.webhook_url),
      emailNotifications: Boolean(row.email_notifications),
      aiAssistantEnabled: Boolean(row.ai_assistant_enabled),
    },
    updatedAt: String(row.updated_at),
  };
}

export async function getSystemSettings(): Promise<SystemSettings> {
  const db = await ensureSettingsSchema();
  const res = await db.execute("SELECT * FROM system_settings WHERE id = 1");
  if (res.rows.length > 0) {
    return mapRow(res.rows[0] as Record<string, unknown>);
  }
  const now = new Date().toISOString();
  await db.execute({
    sql: `INSERT OR IGNORE INTO system_settings (
      id, app_name, tagline, primary_color, support_email,
      maintenance_mode, allow_demo_access,
      webhooks_enabled, webhook_url, email_notifications, ai_assistant_enabled,
      updated_at
    ) VALUES (1, ?, ?, ?, ?, 0, 1, 0, '', 1, 1, ?)`,
    args: [
      defaults.appName,
      defaults.tagline,
      defaults.primaryColor,
      defaults.supportEmail,
      now,
    ],
  });
  const seeded = await db.execute("SELECT * FROM system_settings WHERE id = 1");
  return mapRow(seeded.rows[0] as Record<string, unknown>);
}

export async function updateSystemSettings(
  patch: SystemSettingsUpdate,
  actor?: { id: string; name: string; role: "admin" | "user" },
): Promise<SystemSettings> {
  const current = await getSystemSettings();
  const next: SystemSettings = {
    appName: patch.appName ?? current.appName,
    tagline: patch.tagline ?? current.tagline,
    primaryColor: patch.primaryColor ?? current.primaryColor,
    supportEmail: patch.supportEmail ?? current.supportEmail,
    maintenanceMode: patch.maintenanceMode ?? current.maintenanceMode,
    allowDemoAccess: patch.allowDemoAccess ?? current.allowDemoAccess,
    integrations: {
      webhooksEnabled:
        patch.integrations?.webhooksEnabled ??
        current.integrations.webhooksEnabled,
      webhookUrl:
        patch.integrations?.webhookUrl ?? current.integrations.webhookUrl,
      emailNotifications:
        patch.integrations?.emailNotifications ??
        current.integrations.emailNotifications,
      aiAssistantEnabled:
        patch.integrations?.aiAssistantEnabled ??
        current.integrations.aiAssistantEnabled,
    },
    updatedAt: new Date().toISOString(),
  };

  const db = await ensureSettingsSchema();
  await db.execute({
    sql: `UPDATE system_settings SET
      app_name = ?, tagline = ?, primary_color = ?, support_email = ?,
      maintenance_mode = ?, allow_demo_access = ?,
      webhooks_enabled = ?, webhook_url = ?, email_notifications = ?, ai_assistant_enabled = ?,
      updated_at = ?
      WHERE id = 1`,
    args: [
      next.appName,
      next.tagline,
      next.primaryColor,
      next.supportEmail,
      next.maintenanceMode ? 1 : 0,
      next.allowDemoAccess ? 1 : 0,
      next.integrations.webhooksEnabled ? 1 : 0,
      next.integrations.webhookUrl,
      next.integrations.emailNotifications ? 1 : 0,
      next.integrations.aiAssistantEnabled ? 1 : 0,
      next.updatedAt,
    ],
  });

  if (actor) {
    try {
      await db.execute({
        sql: `INSERT INTO audit_logs (
          id, actor_id, actor_name, actor_role, action, resource_type, resource_id, summary, changes_json, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          randomUUID(),
          actor.id,
          actor.name,
          actor.role,
          "settings.updated",
          "system_settings",
          "1",
          "Updated platform system settings",
          JSON.stringify(patch),
          next.updatedAt,
        ],
      });
    } catch {
      // audit-logs kit may not be installed
    }
  }

  return next;
}

export async function restoreSystemSettings(actor: {
  id: string;
  name: string;
  role: "admin" | "user";
}) {
  return updateSystemSettings(defaults, actor);
}
