import { NextResponse } from "next/server";
import {
  hasFormBody,
  isSameOrigin,
  redirectTo,
} from "../../../../lib/form-request";
import { getSession } from "../../../../lib/session";
import {
  restoreSystemSettings,
  updateSystemSettings,
} from "../../../../lib/system-settings";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  const session = await getSession();
  if (!session) return redirectTo("/sign-in");
  if (session.role !== "operator") {
    return new NextResponse("Forbidden", { status: 403 });
  }
  if (!hasFormBody(request, "application/x-www-form-urlencoded", 16 * 1024)) {
    return new NextResponse("Invalid form submission", { status: 400 });
  }
  const form = await request.formData();
  const actor = { id: session.id, name: "Operator", role: "admin" } as const;
  if (form.get("intent") === "reset") {
    await restoreSystemSettings(actor);
    return redirectTo("/dashboard/settings");
  }
  const appName = String(form.get("appName") ?? "").trim();
  const tagline = String(form.get("tagline") ?? "").trim();
  const primaryColor = String(form.get("primaryColor") ?? "#0f172a").trim();
  const supportEmail = String(form.get("supportEmail") ?? "").trim();

  if (!appName || !/^#[0-9a-fA-F]{6}$/.test(primaryColor)) {
    return new NextResponse("Invalid settings input", { status: 400 });
  }

  await updateSystemSettings(
    {
      appName,
      tagline,
      primaryColor,
      supportEmail,
      maintenanceMode: form.get("maintenanceMode") === "on",
      allowDemoAccess: form.get("allowDemoAccess") === "on",
      integrations: {
        webhooksEnabled: form.get("webhooksEnabled") === "on",
      },
    },
    actor,
  );

  return redirectTo("/dashboard/settings");
}
