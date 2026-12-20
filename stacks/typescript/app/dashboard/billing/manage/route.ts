import { NextResponse } from "next/server";
import {
  hasFormBody,
  isSameOrigin,
  redirectTo,
} from "../../../../lib/form-request";
import { getSession } from "../../../../lib/session";
import { findBillingPlan, subscribeToPlan } from "../../../../lib/billing";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return new NextResponse("Forbidden", { status: 403 });
  }
  const session = await getSession();
  if (!session) return redirectTo("/sign-in");
  if (!hasFormBody(request, "application/x-www-form-urlencoded", 4 * 1024)) {
    return new NextResponse("Invalid form submission", { status: 400 });
  }
  const form = await request.formData();
  const planId = String(form.get("planId") ?? "").trim();
  if (!findBillingPlan(planId)) {
    return new NextResponse("Unknown billing plan", { status: 400 });
  }
  await subscribeToPlan(session.id, planId);
  return redirectTo("/dashboard/billing");
}
