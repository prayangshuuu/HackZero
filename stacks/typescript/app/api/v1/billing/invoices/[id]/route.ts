import { NextResponse } from "next/server";
import { apiError } from "../../../../../../lib/api";
import { requireApiUser } from "../../../../../../lib/api-auth";
import { getInvoice } from "../../../../../../lib/billing";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const invoice = await getInvoice(auth.user.id, id);
  if (!invoice) {
    return apiError(404, "not_found", "Invoice not found.");
  }
  return NextResponse.json({ invoice });
}
