import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { requireCustomer } from "@/lib/services/authService";
import { logger } from "@/lib/utils/logger";
import { cancelBooking } from "@/lib/application/booking.service";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { enforceBookingSecurity } from "@/lib/utils/bookingGuard";
import { toBookingId, toProfileId } from "@/lib/domain/brand";
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "booking.[id].DELETE" });

  try {
    const securityResponse = await enforceBookingSecurity(_request);
    if (securityResponse) return securityResponse;

    const response = NextResponse.next();
    const current = await requireCustomer({
      mode: "throw",
      route: "booking.[id].DELETE",
    }, response);

    const { id: bookingId } = await params;
    if (!bookingId || typeof bookingId !== "string") {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Missing booking ID." } },
        { status: 400, headers: response.headers },
      );
    }

    const cancelled = await cancelBooking(
      { bookingId: toBookingId(bookingId) },
      {
        userId: current.user.id,
        customerProfileId: toProfileId(current.profile!.id),
        correlationId,
      },
    );

    log.info("Booking cancelled", {
      bookingId: cancelled.id,
      userId: current.user.id,
    });

    return NextResponse.json({ success: true, data: cancelled }, { headers: response.headers });
  } catch (error) {
    log.error("Error in booking cancel route", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}
