import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { requireCustomer } from "@/lib/services/authService";
import { logger } from "@/lib/utils/logger";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { changePasswordSchema } from "@/lib/utils/validation";
import { updatePasswordForCurrentUser } from "@/lib/application/profile.service";
import { toProfileId } from "@/lib/domain/brand";

export async function POST(request: Request) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "profile.password" });
  try {
    const response = NextResponse.next();
    const current = await requireCustomer({
      mode: "throw",
      route: "profile.password",
    }, response);

    const json = (await request.json()) as unknown;
    const parsed = changePasswordSchema.safeParse(json);

    if (!parsed.success) {
      logger.warn("Password change validation failed", {
        userId: current.user.id,
        issues: parsed.error.issues,
      });
      return NextResponse.json(
        {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message:
              parsed.error.issues[0]?.message ?? "Invalid password data.",
          },
        },
        { status: 400 },
      );
    }

    await updatePasswordForCurrentUser(
      {
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
      },
      {
        userId: current.user.id,
        profileId: toProfileId(current.profile!.id),
        email: current.user.email ?? "",
      },
      undefined,
      response,
    );

    return NextResponse.json({ success: true }, { headers: response.headers });
  } catch (error) {
    log.error("Unexpected error in password update route", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}
