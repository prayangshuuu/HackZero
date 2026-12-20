import "server-only";

export function isSameOrigin(request: Request) {
  const origin = URL.parse(request.headers.get("origin") ?? "");
  const expected = process.env.HACKZERO_ORIGIN;
  if (!origin) return false;
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname);
  if (origin.protocol !== "https:" && !(local && origin.protocol === "http:")) {
    return false;
  }
  return expected
    ? origin.origin === expected
    : origin.host === request.headers.get("host");
}

export function redirectTo(path: string) {
  return new Response(null, {
    status: 303,
    headers: { Location: path, "Cache-Control": "no-store" },
  });
}

export function hasFormBody(request: Request, type: string, limit: number) {
  const length = Number(request.headers.get("content-length"));
  return (
    request.headers.get("content-type")?.split(";")[0] === type &&
    Number.isInteger(length) &&
    length > 0 &&
    length <= limit
  );
}
