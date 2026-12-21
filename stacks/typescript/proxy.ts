import { type NextRequest, NextResponse } from "next/server";
import { maintenanceApplies } from "./lib/maintenance";
import { readSession, sessionCookie } from "./lib/session";

export async function proxy(request: NextRequest) {
  const session = await readSession(request.cookies.get(sessionCookie)?.value);
  if (!session) {
    const response = NextResponse.redirect(new URL("/sign-in", request.url));
    response.headers.set("Cache-Control", "no-store");
    return response;
  }
  const { pathname } = request.nextUrl;
  if (
    session.role !== "operator" &&
    (pathname === "/dashboard/admin" ||
      pathname.startsWith("/dashboard/admin/"))
  ) {
    return new NextResponse(null, {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }
  if (await maintenanceApplies(session.role === "operator")) {
    return new NextResponse(
      "HackZero is undergoing maintenance. Try again later.",
      {
        status: 503,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }
  return NextResponse.next();
}

export const config = { matcher: ["/dashboard/:path*"] };
