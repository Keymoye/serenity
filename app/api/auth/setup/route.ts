import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerAuthClient } from "@/lib/infra/supabase/authClient";
import { ensureOAuthProfile } from "@/lib/application/auth.service";
import { logger } from "@/lib/utils/logger";
import { resolveSafeRedirectPath } from "@/lib/utils/safeRedirect";
import { verifyCsrfOrigin } from "@/lib/utils/csrf";

export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const next = resolveSafeRedirectPath(searchParams.get("next"), "/dashboard");

  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const expectedHost = request.headers.get("host") ?? "";
  const csrf = verifyCsrfOrigin(origin, referer, expectedHost);
  if (!csrf.ok) {
    return NextResponse.json(
      { error: "Request origin does not match." },
      { status: 403 },
    );
  }

  const response = NextResponse.json({ success: true, next });
  const supabase = await getSupabaseServerAuthClient(response);

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    logger.warn("Auth setup retry — no valid session", { error: userError });
    return NextResponse.json(
      { error: "Your session has expired. Please sign in again." },
      { status: 401 }
    );
  }

  try {
    await ensureOAuthProfile(user);
  } catch (profileError) {
    logger.error("Profile ensure failed on retry", profileError, { userId: user.id });
    return NextResponse.json(
      { error: "Unable to create profile. Please try again or contact support." },
      { status: 500 }
    );
  }

  return response;
}