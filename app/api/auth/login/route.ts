import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { logger } from "@/lib/utils/logger";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { loginSchema } from "@/lib/utils/validation";
import { getSupabaseServerAuthClient } from "@/lib/infra/supabase/authClient";
import { checkRateLimit, authRatelimit } from "@/lib/infra/upstash/ratelimit";
import { verifyCsrfOrigin } from "@/lib/utils/csrf";

export async function POST(req: Request) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "auth.login" });

  try {
    // Rate limit by IP
    const ip = req.headers.get("x-forwarded-for")
      ?? req.headers.get("x-real-ip")
      ?? "anonymous"
    const { blocked, headers } =
      await checkRateLimit(
        `login:${ip}`,
        authRatelimit
      )
    if (blocked) {
      return NextResponse.json(
        { success: false, error: { code: "RATE_LIMITED", message: "Too many attempts. Try again later." } },
        { status: 429, headers }
      )
    }

    const origin = req.headers.get("origin");
    const referer = req.headers.get("referer");
    const expectedHost = req.headers.get("host") ?? "";
    const csrf = verifyCsrfOrigin(origin, referer, expectedHost);
    if (!csrf.ok) {
      return NextResponse.json(
        { success: false, error: { code: "CSRF_FAILED", message: csrf.error?.message } },
        { status: 403 },
      );
    }

    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input." } },
        { status: 400 },
      );
    }

    // Create response first so cookies can be attached
    const response = NextResponse.json({ success: true });

    // Get auth client with response for cookie writing
    const supabase = await getSupabaseServerAuthClient(response);

    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error || !data.session) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "INVALID_CREDENTIALS",
            message: error?.message ?? "Invalid email or password",
          },
        },
        { status: 401 }
      );
    }

    return response;
  } catch (error) {
    log.error("POST /api/auth/login failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

