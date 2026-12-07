/**
 * Extract the client IP from a request.
 *
 * Reads `x-forwarded-for` (first entry) then falls back to `x-real-ip`.
 * Returns null when no header is present so callers can decide a default.
 *
 * Shared by rate limiting and any other IP-based logic.
 */
export function getClientIp(request: Request): string | null {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const firstIp = xff.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp;
  return null;
}
