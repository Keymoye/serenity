import { randomUUID } from "crypto";
import { NextResponse, NextRequest } from "next/server";
import { requireCustomer } from "@/lib/services/authService";
import { logger } from "@/lib/utils/logger";
import { bookingLockSchema } from "@/lib/utils/validation";
import { lockSlot } from "@/lib/application/booking.service";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { enforceBookingSecurity } from "@/lib/utils/bookingGuard";
import { toTimeSlotId, toProfileId } from "@/lib/domain/brand";

export async function POST(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "booking.lock.POST" });

  try {
    const current = await requireCustomer();
    const body = await req.json();
    const input = bookingLockSchema.parse(body);
    const context = {
      userId: current.user.id,
      customerProfileId: current.profile?.id ? toProfileId(current.profile.id) : toProfileId("p1"),
    };
    await enforceBookingSecurity(req);
    await lockSlot({ timeSlotId: toTimeSlotId(input.timeSlotId) }, context);
    return NextResponse.json({ success: true });
  } catch (error) {
    log.error("POST /api/booking/lock failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}