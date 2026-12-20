import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "../../../../lib/api";
import { requireApiUser } from "../../../../lib/api-auth";
import {
  getSystemSettings,
  updateSystemSettings,
  type SystemSettingsUpdate,
} from "../../../../lib/system-settings";

function isValidHexColor(value: string) {
  return /^#[0-9a-fA-F]{6}$/.test(value);
}

export async function GET(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const settings = await getSystemSettings();
  return NextResponse.json({ settings });
}

export async function PATCH(request: Request) {
  const auth = await requireApiUser(request, "admin");
  if (!auth.ok) return auth.response;

  const body = await parseJsonBody<Record<string, unknown>>(request);
  if (!body) {
    return apiError(400, "invalid_request", "A JSON object body is required.");
  }

  const patch: SystemSettingsUpdate = {};
  if (body.appName !== undefined) {
    if (
      typeof body.appName !== "string" ||
      body.appName.trim().length === 0 ||
      body.appName.length > 80
    ) {
      return apiError(
        400,
        "invalid_request",
        "appName must be a non-empty string up to 80 characters.",
      );
    }
    patch.appName = body.appName.trim();
  }
  if (body.tagline !== undefined) {
    if (typeof body.tagline !== "string" || body.tagline.length > 160) {
      return apiError(400, "invalid_request", "tagline is invalid.");
    }
    patch.tagline = body.tagline.trim();
  }
  if (body.primaryColor !== undefined) {
    if (
      typeof body.primaryColor !== "string" ||
      !isValidHexColor(body.primaryColor)
    ) {
      return apiError(
        400,
        "invalid_request",
        "primaryColor must be a 6-digit hex color like #0f172a.",
      );
    }
    patch.primaryColor = body.primaryColor;
  }
  if (body.supportEmail !== undefined) {
    if (
      typeof body.supportEmail !== "string" ||
      body.supportEmail.length > 254
    ) {
      return apiError(400, "invalid_request", "supportEmail is invalid.");
    }
    patch.supportEmail = body.supportEmail.trim();
  }
  if (body.maintenanceMode !== undefined) {
    if (typeof body.maintenanceMode !== "boolean") {
      return apiError(400, "invalid_request", "maintenanceMode must be bool.");
    }
    patch.maintenanceMode = body.maintenanceMode;
  }
  if (body.allowDemoAccess !== undefined) {
    if (typeof body.allowDemoAccess !== "boolean") {
      return apiError(400, "invalid_request", "allowDemoAccess must be bool.");
    }
    patch.allowDemoAccess = body.allowDemoAccess;
  }
  if (body.integrations !== undefined) {
    if (
      typeof body.integrations !== "object" ||
      body.integrations === null ||
      Array.isArray(body.integrations)
    ) {
      return apiError(
        400,
        "invalid_request",
        "integrations must be an object.",
      );
    }
    const raw = body.integrations as Record<string, unknown>;
    patch.integrations = {};
    if (raw.webhooksEnabled !== undefined) {
      if (typeof raw.webhooksEnabled !== "boolean") {
        return apiError(
          400,
          "invalid_request",
          "webhooksEnabled must be boolean.",
        );
      }
      patch.integrations.webhooksEnabled = raw.webhooksEnabled;
    }
    if (raw.webhookUrl !== undefined) {
      if (typeof raw.webhookUrl !== "string" || raw.webhookUrl.length > 300) {
        return apiError(400, "invalid_request", "webhookUrl is invalid.");
      }
      patch.integrations.webhookUrl = raw.webhookUrl.trim();
    }
    if (raw.emailNotifications !== undefined) {
      if (typeof raw.emailNotifications !== "boolean") {
        return apiError(
          400,
          "invalid_request",
          "emailNotifications must be boolean.",
        );
      }
      patch.integrations.emailNotifications = raw.emailNotifications;
    }
    if (raw.aiAssistantEnabled !== undefined) {
      if (typeof raw.aiAssistantEnabled !== "boolean") {
        return apiError(
          400,
          "invalid_request",
          "aiAssistantEnabled must be boolean.",
        );
      }
      patch.integrations.aiAssistantEnabled = raw.aiAssistantEnabled;
    }
  }

  const settings = await updateSystemSettings(patch, auth.user);
  return NextResponse.json({ settings });
}
