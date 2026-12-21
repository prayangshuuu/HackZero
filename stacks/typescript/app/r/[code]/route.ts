import { redirectTo } from "../../../lib/form-request";

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> },
) {
  const { code } = await context.params;
  return redirectTo(`/register?ref=${encodeURIComponent(code)}`);
}
