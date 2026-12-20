import { NextResponse } from "next/server";
import { requireApiUser } from "../../../../../lib/api-auth";
import { BILLING_PLANS } from "../../../../../lib/billing";

export async function GET(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  return NextResponse.json({ plans: BILLING_PLANS });
}
