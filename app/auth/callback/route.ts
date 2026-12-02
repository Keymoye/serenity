import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerAuthClient } from "@/lib/infra/supabase/authClient";
import { ensureOAuthProfile } from "@/lib/application/auth.service";
import { logger } from "@/lib/utils/logger";
import { resolveSafeRedirectPath } from "@/lib/utils/safeRedirect";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const searchParams = requestUrl.searchParams;

  const code = searchParams.get("code");

  // Derive the origin from the actual Host header, not request.url.
  // Next.js normalizes request.url (127.0.0.1 -> localhost), which would flip
  // the redirect host. The session cookie set on this response is host-only for
  // the actual connection host, so the redirect must stay on that same host or
  // the browser will drop the cookie and middleware sees no session.
  const host = request.headers.get("host") || requestUrl.host;
  const origin = `${requestUrl.protocol}//${host}`;

  // Validate next param — prevent open redirect (shared rule with the login page).
  const redirectTo = resolveSafeRedirectPath(searchParams.get("next"), "/dashboard");

  if (!code) {
    // No code = direct visit or error
    // Redirect to login with error param
    return NextResponse.redirect(
      new URL("/auth/login?error=missing_code", origin)
    );
  }

  // Create response first so session cookies from exchangeCodeForSession
  // are explicitly written onto the redirect response (mirrors /api/auth/login).
  const response = NextResponse.redirect(new URL(redirectTo, origin));
  const supabase = await getSupabaseServerAuthClient(response);

  // Exchange the code for a session
  // This is required for both OAuth and magic link PKCE flows
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error || !data.user) {
    logger.error("Auth callback exchange failed", error, { userId: data.user?.id });
    return NextResponse.redirect(
      new URL("/auth/login?error=auth_failed", origin)
    );
  }

  // Ensure a profile row exists for OAuth/magic link users.
  // If this fails, send the user to /auth/setup to retry (S3).
  try {
    await ensureOAuthProfile(data.user);
  } catch (profileError) {
    logger.error("Profile ensure failed in callback — redirecting to setup", profileError, { userId: data.user.id });
    const setupUrl = new URL("/auth/setup", origin);
    setupUrl.searchParams.set("next", redirectTo);
    return NextResponse.redirect(setupUrl);
  }

  return response;
}
