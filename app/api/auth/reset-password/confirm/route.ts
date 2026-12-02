import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { logger } from "@/lib/utils/logger";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { confirmPasswordRecovery } from "@/lib/application/auth.service";
import { verifyCsrfOrigin } from "@/lib/utils/csrf";
import { z } from "zod";

const ConfirmSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  password: z.string().min(8),
});

export async function POST(req: Request) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "auth.resetPassword.confirm" });

  try {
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
    const parsed = ConfirmSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "This password reset link is invalid or has expired. Please request a new one." } },
        { status: 400 },
      );
    }

    const response = NextResponse.next();
    await confirmPasswordRecovery(
      {
        accessToken: parsed.data.access_token,
        refreshToken: parsed.data.refresh_token,
        password: parsed.data.password,
      },
      undefined,
      response,
    );

    return NextResponse.json({ success: true }, { headers: response.headers });
  } catch (error) {
    log.error("POST /api/auth/reset-password/confirm failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

