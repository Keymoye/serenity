import { randomUUID } from "crypto";
import { NextResponse, NextRequest } from "next/server";
import { requireCustomer } from "@/lib/services/authService";
import { logger } from "@/lib/utils/logger";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { changePasswordSchema } from "@/lib/utils/validation";
import { updatePasswordForCurrentUser } from "@/lib/application/profile.service";
import { toProfileId } from "@/lib/domain/brand";

export async function POST(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "password.POST" });

  try {
    await requireCustomer();
    const body = await req.json();
    const input = changePasswordSchema.parse(body);
    const context = { userId: "customer", profileId: toProfileId("p1"), email: "customer@serenity.spa" };
    await updatePasswordForCurrentUser(input, context);
    return NextResponse.json({ success: true });
  } catch (error) {
    log.error("POST /api/profile/password failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}