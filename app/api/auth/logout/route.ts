import { NextResponse } from "next/server";
import { logger } from "@/lib/utils/logger";
import { randomUUID } from "crypto";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { logout } from "@/lib/application/auth.service";
import { verifyCsrfOrigin } from "@/lib/utils/csrf";

export async function POST(request: Request) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "auth.logout" });
  try {
    const origin = request.headers.get("origin");
    const referer = request.headers.get("referer");
    const expectedHost = request.headers.get("host") ?? "";
    const csrf = verifyCsrfOrigin(origin, referer, expectedHost);
    if (!csrf.ok) {
      return NextResponse.json(
        { success: false, error: { code: "CSRF_FAILED", message: csrf.error?.message } },
        { status: 403 },
      );
    }

    const response = NextResponse.redirect(new URL('/', request.url));
    await logout(undefined, response);
    return response;
  } catch (error) {
    log.error("Unexpected error in logout route", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

