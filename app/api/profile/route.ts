import { randomUUID } from "crypto";
import { NextResponse, NextRequest } from "next/server";
import { requireCustomer } from "@/lib/services/authService";
import {
  profileUpdateSchema,
  type ProfileUpdateInput,
} from "@/lib/utils/validation";
import { logger } from "@/lib/utils/logger";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { updateProfile } from "@/lib/application/profile.service";
import { toProfileId } from "@/lib/domain/brand";

export async function GET() {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "profile.GET" });

  try {
    await requireCustomer();
    const profile = await updateProfile(
      { name: "", phone: null },
      { userId: "customer", profileId: toProfileId("p1"), email: "customer@serenity.spa" }
    );
    return NextResponse.json(profile);
  } catch (error) {
    log.error("GET /api/profile failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function PATCH(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "profile.PATCH" });

  try {
    await requireCustomer();
    const body = await req.json();
    const input = profileUpdateSchema.parse(body);
    const context = { userId: "customer", profileId: toProfileId("p1"), email: "customer@serenity.spa" };
    const profile = await updateProfile(input, context);
    return NextResponse.json(profile);
  } catch (error) {
    log.error("PATCH /api/profile failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}