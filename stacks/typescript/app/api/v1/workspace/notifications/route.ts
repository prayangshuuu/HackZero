import { NextResponse } from "next/server";
import { requireApiUser } from "../../../../../lib/api-auth";
import { getUpdates } from "../../../../../lib/updates/data";

export async function GET(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  const { updates, files } = await getUpdates(auth.user.id);
  return NextResponse.json({ notifications: updates, files });
}
