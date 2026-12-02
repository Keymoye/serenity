import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { requireCustomer } from "@/lib/services/authService";
import { logger } from "@/lib/utils/logger";
import { bookingConfirmSchema } from "@/lib/domain/booking.types";
import type { BookingConfirmInput } from "@/lib/domain/booking.types";
import { confirmBooking } from "@/lib/application/booking.service";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { ValidationError } from "@/lib/domain/errors";
import { enforceBookingSecurity } from "@/lib/utils/bookingGuard";
import { toProfileId } from "@/lib/domain/brand";

export async function POST(request: Request) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "booking.confirm" });

  try {
    const securityResponse = await enforceBookingSecurity(request);
    if (securityResponse) return securityResponse;

    const response = NextResponse.next();
    const current = await requireCustomer({
      mode: "throw",
      route: "booking.confirm",
    }, response);

    const json = (await request.json()) as unknown;
    const parsed = bookingConfirmSchema.safeParse(json);

    if (!parsed.success) {
      log.warn("Booking confirm validation failed", {
        userId: current.user.id,
        issues: parsed.error.issues,
      });
      throw new ValidationError("Invalid booking data.");
    }

    const payload: BookingConfirmInput = parsed.data;

    const { booking, referenceCode } = await confirmBooking(payload, {
      userId: current.user.id,
      customerProfileId: toProfileId(current.profile!.id),
    });

    log.info("Booking confirmed", {
      bookingId: booking.id,
      referenceCode,
      userId: current.user.id,
    });

    return NextResponse.json({ booking, referenceCode }, { status: 201, headers: response.headers });
  } catch (error) {
    log.error("Error in booking confirm route", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}


