import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { requireCustomer } from "@/lib/services/authService";
import { logger } from "@/lib/utils/logger";
import { bookingLockSchema } from "@/lib/utils/validation";
import { lockSlot } from "@/lib/application/booking.service";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { enforceBookingSecurity } from "@/lib/utils/bookingGuard";
import { toTimeSlotId, toProfileId } from "@/lib/domain/brand";

export async function POST(request: Request) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "booking.lock" });

  try {
    const securityResponse = await enforceBookingSecurity(request);
    if (securityResponse) return securityResponse;

    const response = NextResponse.next();
    const current = await requireCustomer({
      mode: "throw",
      route: "booking.lock",
    }, response);

    const json = (await request.json()) as unknown;
    const parsed = bookingLockSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input." } },
        { status: 400 },
      );
    }

    await lockSlot(
      { timeSlotId: toTimeSlotId(parsed.data.timeSlotId) },
      {
        userId: current.user.id,
        customerProfileId: toProfileId(current.profile!.id),
      },
    );

    return NextResponse.json({ success: true }, { headers: response.headers });
  } catch (error) {
    log.error("Error in lock route", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}


