import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseServerAuthClient } from "./lib/infra/supabase/authClient";
import { logger } from "./lib/utils/logger";

const CUSTOMER_PATHS = ["/dashboard", "/profile", "/book"];
const ADMIN_PREFIX = "/admin";

function isCustomerRoute(pathname: string): boolean {
  return (
    CUSTOMER_PATHS.includes(pathname) ||
    CUSTOMER_PATHS.some((base) => pathname.startsWith(`${base}/`))
  );
}

function isAdminRoute(pathname: string): boolean {
  return pathname === ADMIN_PREFIX || pathname.startsWith(`${ADMIN_PREFIX}/`);
}

export async function middleware(req: NextRequest) {
  const url = req.nextUrl.clone();
  const pathname = url.pathname;

  // Preserve the actual Host header so redirects stay on the host the browser
  // connected to. Next.js normalizes req.nextUrl (127.0.0.1 -> localhost),
  // which would flip the redirect host and drop any host-only session cookie.
  const host = req.headers.get("host") || url.host;
  url.host = host;

  // Create the response up-front so the Supabase SSR client can write any
  // refreshed session cookies onto it. The auth client is created with this
  // response so any token refresh performed during the auth check propagates
  // Set-Cookie headers back to the browser.
  const res = NextResponse.next();

  try {
    const authClient = await getSupabaseServerAuthClient(res);
    const { data: { user }, error: userError } = await authClient.auth.getUser();

    if (userError) {
      logger.error("Failed to read Supabase user in middleware", userError, {
        pathname,
      });
    }

    if (!user) {
      // Both customer and admin routes require an authenticated session.
      // Role enforcement is deliberately NOT done here: the admin role check
      // lives in the guard facade (requireAdmin) in the Node runtime, so the
      // edge middleware stays a cheap session gate with no extra DB round-trip.
      const next = encodeURIComponent(pathname + url.search);
      url.pathname = "/auth/login";
      url.search = `?next=${next}`;
      return NextResponse.redirect(url);
    }

    return res;
  } catch (error) {
    logger.error("Unexpected error in middleware", error, { pathname });
    // On unexpected middleware failure, prefer to fail closed for protected routes.
    const isProtected = isCustomerRoute(pathname) || isAdminRoute(pathname);

    if (isProtected) {
      url.pathname = "/auth/login";
      url.search = `?next=${encodeURIComponent(pathname + url.search)}`;
      return NextResponse.redirect(url);
    }

    return NextResponse.next();
  }
}

export const config = {
  matcher: ["/dashboard/:path*", "/profile/:path*", "/book/:path*", "/api/booking/:path*", "/admin/:path*"],
};
