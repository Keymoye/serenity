import { randomUUID } from "crypto";
import { NextResponse, NextRequest } from "next/server";
import { logger } from "@/lib/utils/logger";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { confirmPasswordRecovery } from "@/lib/application/auth.service";
import { verifyCsrfOrigin } from "@/lib/utils/csrf";
import { z } from "zod";

const ConfirmSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8),
});

export async function POST(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "reset-password.confirm.POST" });

  try {
    await verifyCsrfOrigin(
      req.headers.get("origin"),
      req.headers.get("referer"),
      req.headers.get("host") ?? "",
    );
    const body = await req.json();
    const input = ConfirmSchema.parse(body);
    await (confirmPasswordRecovery as any)({ accessToken: input.token, refreshToken: input.token, password: input.password });
    return NextResponse.json({ success: true });
  } catch (error) {
    log.error("POST /api/auth/reset-password/confirm failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}