import { NextResponse } from "next/server";
import { verifyCsrfOrigin } from "./csrf";
import { getClientIp } from "./clientIp";
import { checkRateLimit, bookingRatelimit } from "@/lib/infra/upstash/ratelimit";

/**
 * Apply the shared security checks to a cookie-authenticated booking request:
 *
 *   1. S5 — CSRF: the request's Origin/Referer host must match this site.
 *   2. S4 — Rate limit: at most BOOKING_RATE_LIMIT_REQUESTS per IP per window.
 *
 * Returns a ready-to-send NextResponse (403 or 429) when a check fails, or
 * `null` when the request may proceed. Keeps individual routes thin and makes
 * the policy easy to unit-test in one place.
 */
export async function enforceBookingSecurity(request: Request): Promise<NextResponse | null> {
  // S5 — CSRF origin verification.
  const host = request.headers.get("host") ?? "";
  const csrf = verifyCsrfOrigin(
    request.headers.get("origin"),
    request.headers.get("referer"),
    host,
  );
  if (!csrf.ok && csrf.error) {
    return NextResponse.json(
      { success: false, error: { code: csrf.error.code, message: csrf.error.message } },
      { status: 403 },
    );
  }

  // S4 — per-IP rate limiting.
  const ip = getClientIp(request) ?? "anonymous";
  const { blocked, headers } = await checkRateLimit(`booking:${ip}`, bookingRatelimit);
  if (blocked) {
    return NextResponse.json(
      {
        success: false,
        error: { code: "RATE_LIMITED", message: "Too many booking requests. Please try again later." },
      },
      { status: 429, headers },
    );
  }

  return null;
}
