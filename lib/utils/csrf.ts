import { ForbiddenError } from "@/lib/domain/errors";

export interface CsrfResult {
  ok: boolean;
  error?: ForbiddenError;
}

/**
 * Verify that a state-changing request originated from this site (CSRF).
 *
 * Compares the request's `Origin` (or `Referer`) host against the expected
 * host. Used on cookie-authenticated POST/PUT/DELETE routes so a malicious
 * page cannot trigger actions with the victim's session cookie.
 *
 * - No Origin/Referer header → treated as same-origin (direct API call /
 *   non-browser client) and allowed. Browsers always send Origin on
 *   cross-origin POSTs, so a missing header is not a cross-origin browser
 *   request.
 * - Origin host differs from expected → reject with ForbiddenError (403).
 *
 * @param origin  The `Origin` header value (or null).
 * @param referer The `Referer` header value (or null), used as a fallback.
 * @param expectedHost  The host this site is served from, e.g. "serenity.test"
 *                      or "localhost:3000".
 */
export function verifyCsrfOrigin(
  origin: string | null,
  referer: string | null,
  expectedHost: string,
): CsrfResult {
  const source = origin ?? referer;

  // No origin info → not a cross-origin browser request; allow.
  if (!source) {
    return { ok: true };
  }

  let requestHost: string;
  try {
    requestHost = new URL(source).host;
  } catch {
    // Malformed Origin/Referer — treat as untrusted and reject.
    return {
      ok: false,
      error: new ForbiddenError("Invalid request origin."),
    };
  }

  // Strip a trailing slash if present (e.g. "localhost:3000/").
  const normalizedExpected = expectedHost.replace(/\/+$/, "");

  if (requestHost !== normalizedExpected) {
    return {
      ok: false,
      error: new ForbiddenError("Request origin does not match."),
    };
  }

  return { ok: true };
}
