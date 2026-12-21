import "server-only";
import { NextResponse } from "next/server";

export type ApiErrorCode =
  | "invalid_request"
  | "unauthorized"
  | "invalid_credentials"
  | "forbidden"
  | "demo_disabled"
  | "not_found"
  | "method_not_allowed"
  | "maintenance"
  | "rate_limited";

export function apiError(status: number, code: ApiErrorCode, message: string) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function parseJsonBody<T>(request: Request): Promise<T | null> {
  try {
    const data = (await request.json()) as unknown;
    if (typeof data !== "object" || data === null || Array.isArray(data)) {
      return null;
    }
    return data as T;
  } catch {
    return null;
  }
}
