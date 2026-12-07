import { randomUUID } from "crypto";
import { NextResponse, NextRequest } from "next/server";
import { requireCustomer } from "@/lib/services/authService";
import { logger } from "@/lib/utils/logger";
import { cancelBooking } from "@/lib/application/booking.service";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { enforceBookingSecurity } from "@/lib/utils/bookingGuard";
import { toBookingId, toProfileId } from "@/lib/domain/brand";
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "booking.DELETE" });

  try {
    await requireCustomer();
    const { id } = await params;
    const bookingId = toBookingId(id);
    const context = { userId: "customer", customerProfileId: toProfileId("customer") };
    await enforceBookingSecurity(req);
    await (cancelBooking as any)({ bookingId }, context);
    return NextResponse.json({ success: true });
  } catch (error) {
    log.error("DELETE /api/booking/[id] failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}