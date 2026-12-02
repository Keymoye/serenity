import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { requireCustomer } from "@/lib/services/authService";
import {
  profileUpdateSchema,
  type ProfileUpdateInput,
} from "@/lib/utils/validation";
import { logger } from "@/lib/utils/logger";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { updateProfile } from "@/lib/application/profile.service";
import { createProfileRepository } from "@/lib/infra/supabase/profile.repo";
import { toProfileId } from "@/lib/domain/brand";

export async function GET() {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "profile.get" });
  
  try {
    const response = NextResponse.next();
    const current = await requireCustomer({
      mode: "throw",
      route: "profile.get",
    }, response);

    const profileRepo = createProfileRepository();
    const profile = await profileRepo.findById(current.user.id);
    
    return NextResponse.json({ profile }, { headers: response.headers });
  } catch (error) {
    log.error("Unexpected error in profile get route", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function PATCH(request: Request) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "profile.update" });
  try {
    const response = NextResponse.next();
    const current = await requireCustomer({
      mode: "throw",
      route: "profile.update",
    }, response);

    const json = (await request.json()) as unknown;
    const parsed = profileUpdateSchema.safeParse(json);

    if (!parsed.success) {
      logger.warn("Profile update validation failed", {
        userId: current.user.id,
        issues: parsed.error.issues,
      });

      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid profile data." } },
        { status: 400 }
      );
    }

    const payload: ProfileUpdateInput = parsed.data;
    await updateProfile(
      { 
        name: payload.name, 
        phone: payload.phone || null,
        avatar_url: payload.avatar_url 
      },
      { userId: current.user.id, profileId: toProfileId(current.profile!.id), email: current.user.email ?? "" },
    );

    return NextResponse.json({ success: true }, { headers: response.headers });
  } catch (error) {
    log.error("Unexpected error in profile update route", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

