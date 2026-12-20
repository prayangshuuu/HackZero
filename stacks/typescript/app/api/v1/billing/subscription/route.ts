import { NextResponse } from "next/server";
import { apiError, parseJsonBody } from "../../../../../lib/api";
import { requireApiUser } from "../../../../../lib/api-auth";
import {
  findBillingPlan,
  getSubscription,
  subscribeToPlan,
} from "../../../../../lib/billing";

export async function GET(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  return NextResponse.json({
    subscription: await getSubscription(auth.user.id),
  });
}

export async function POST(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const body = await parseJsonBody<{ planId?: unknown }>(request);
  const planId = typeof body?.planId === "string" ? body.planId.trim() : "";
  if (!planId || !findBillingPlan(planId)) {
    return apiError(400, "invalid_request", "A valid planId is required.");
  }
  const result = await subscribeToPlan(auth.user.id, planId);
  return NextResponse.json(result, { status: 201 });
}
