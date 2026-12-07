/**
 * Safe redirect validation for post-authentication redirect targets.
 *
 * Used by the login page and the OAuth callback so there is ONE rule for
 * "is this `next` value safe to navigate to" (fixes S1 open redirect).
 *
 * A safe target is a root-relative internal path:
 * - starts with "/"
 * - is not protocol-relative ("//evil.com")
 * - contains no backslashes (browsers normalize "\evil.com" -> "evil.com")
 * - contains no control characters (browsers strip \t / \n from URLs,
 *   which can smuggle a "//" past a naive check)
 *
 * Absolute URLs (https://…), relative paths (dashboard), and script
 * schemes (javascript:…) are all rejected.
 */

const CONTROL_CHARS = /[\u0000-\u001f]/;

export function isSafeRedirectPath(value: unknown): value is string {
  if (typeof value !== "string") return false;

  const path = value.trim();

  if (!path.startsWith("/")) return false;
  if (path.startsWith("//")) return false;
  if (path.includes("\\")) return false;
  if (CONTROL_CHARS.test(path)) return false;

  return true;
}

/**
 * Returns `value` when it is a safe internal redirect target,
 * otherwise `fallback` (default "/dashboard").
 */
export function resolveSafeRedirectPath(
  value: unknown,
  fallback = "/dashboard"
): string {
  return isSafeRedirectPath(value) ? value.trim() : fallback;
}
