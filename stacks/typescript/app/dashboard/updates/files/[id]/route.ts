import { getSession } from "../../../../../lib/session";
import { getFile } from "../../../../../lib/updates/data";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session) return new Response(null, { status: 401 });
  const { id } = await params;
  const file = id.length === 36 ? await getFile(session.id, id) : null;
  if (!file) return new Response(null, { status: 404 });
  return new Response(file.content, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${file.name}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
