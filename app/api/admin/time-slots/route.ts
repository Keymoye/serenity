import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { logger } from "@/lib/utils/logger";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { requireAdmin } from "@/lib/services/authService";
import { adminTimeSlotCreateSchema, adminTimeSlotDeleteSchema } from "@/lib/utils/validation";
import { listTimeSlotsAdmin, createTimeSlotAdmin, updateTimeSlotAdmin, deleteTimeSlotAdmin } from "@/lib/application/admin.service";

export async function GET() {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.timeSlots.GET" });

  try {
    const response = NextResponse.next();
    const current = await requireAdmin(undefined, response);

    const slots = await listTimeSlotsAdmin({ userId: current.user.id, role: current.profile!.role });
    return NextResponse.json(
      (slots ?? []).map((s) => ({
        id: s.id,
        therapist_id: s.therapist_id,
        start_time: s.start_time,
        end_time: s.end_time,
        is_available: s.is_available,
      })),
      { headers: response.headers }
    );
  } catch (error) {
    log.error("GET /api/admin/time-slots failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function POST(req: Request) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.timeSlots.POST" });

  try {
    const response = NextResponse.next();
    const current = await requireAdmin(undefined, response);

    const body = await req.json();
    const parsed = adminTimeSlotCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input." } },
        { status: 400 },
      );
    }

    await createTimeSlotAdmin(
      parsed.data,
      { userId: current.user.id, role: current.profile!.role },
    );

    return NextResponse.json({ success: true }, { status: 201, headers: response.headers });
  } catch (error) {
    log.error("POST /api/admin/time-slots failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function DELETE(req: Request) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.timeSlots.DELETE" });

  try {
    const response = NextResponse.next();
    const current = await requireAdmin(undefined, response);

    const body = await req.json();
    const parsed = adminTimeSlotDeleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input." } },
        { status: 400 },
      );
    }

    await deleteTimeSlotAdmin(
      parsed.data.id,
      { userId: current.user.id, role: current.profile!.role },
    );
    return NextResponse.json({ success: true }, { headers: response.headers });
  } catch (error) {
    log.error("DELETE /api/admin/time-slots failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function PUT(req: Request) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.timeSlots.PUT" });

  try {
    const response = NextResponse.next();
    const current = await requireAdmin(undefined, response);

    const body = await req.json();
    const id = body?.id;
    if (!id || typeof id !== "string") {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Missing time slot id" } },
        { status: 400 },
      );
    }

    await updateTimeSlotAdmin(
      {
        id,
        therapistId: body?.therapistId,
        start_time: body?.start_time,
        end_time: body?.end_time,
      },
      { userId: current.user.id, role: current.profile!.role },
    );
    return NextResponse.json({ success: true }, { headers: response.headers });
  } catch (error) {
    log.error("PUT /api/admin/time-slots failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

