import { NextResponse } from "next/server";
import { requireApiUser } from "../../../../lib/api-auth";

export async function GET(request: Request) {
  const auth = await requireApiUser(request);
  if (!auth.ok) return auth.response;
  return NextResponse.json({
    presets: [
      { id: "sf", label: "San Francisco", lat: 37.7749, lng: -122.4194 },
      { id: "nyc", label: "New York", lat: 40.7128, lng: -74.006 },
      { id: "london", label: "London", lat: 51.5072, lng: -0.1276 },
    ],
  });
}
