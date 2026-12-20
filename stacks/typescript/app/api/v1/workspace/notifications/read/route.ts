import { NextResponse } from "next/server";
import { requireApiUser } from "../../../../../../lib/api-auth";
import { markRead } from "../../../../../../lib/updates/data";

export async function POST(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  await markRead(auth.user.id);
  return NextResponse.json({ ok: true });
}
