import { randomUUID } from "crypto";
import { NextResponse, NextRequest } from "next/server";
import { requireCustomer } from "@/lib/services/authService";
import { logger } from "@/lib/utils/logger";
import { bookingConfirmSchema } from "@/lib/domain/booking.types";
import type { BookingConfirmInput } from "@/lib/domain/booking.types";
import { confirmBooking } from "@/lib/application/booking.service";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { ValidationError } from "@/lib/domain/errors";
import { enforceBookingSecurity } from "@/lib/utils/bookingGuard";
import { toProfileId } from "@/lib/domain/brand";

export async function POST(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "booking.confirm.POST" });

  try {
    const current = await requireCustomer();
    const security = await enforceBookingSecurity(req);
    if (security) return security;
    const body = await req.json();
    const input = bookingConfirmSchema.parse(body);
    const context = {
      userId: current.user.id,
      customerProfileId: current.profile?.id ? toProfileId(current.profile.id) : toProfileId("p1"),
    };
    const result = await confirmBooking(input as BookingConfirmInput, context);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    log.error("POST /api/booking/confirm failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}