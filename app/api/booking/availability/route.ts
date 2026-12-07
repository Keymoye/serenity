import { randomUUID } from "crypto";
import { NextResponse, NextRequest } from "next/server";
import { requireCustomer } from "@/lib/services/authService";
import { logger } from "@/lib/utils/logger";
import { getAvailability } from "@/lib/application/booking.service";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { ValidationError } from "@/lib/domain/errors";
import { toServiceId, toTherapistId } from "@/lib/domain/brand";
import { availabilitySchema } from "@/lib/utils/validation";

export async function GET(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "availability.GET" });

  try {
    const current = await requireCustomer();
    const { searchParams } = new URL(req.url);
    const serviceId = searchParams.get("serviceId");
    const therapistId = searchParams.get("therapistId");
    const date = searchParams.get("date");

    if (!serviceId || !date) {
      throw new ValidationError("Missing parameters.", { serviceId, therapistId, date });
    }

    const slots = await getAvailability(
      { serviceId: toServiceId(serviceId), therapistId: therapistId ? toTherapistId(therapistId) : undefined, date },
      { userId: current.user.id },
    );
    return NextResponse.json({ slots });
  } catch (error) {
    log.error("GET /api/booking/availability failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}