import { randomUUID } from "crypto";
import { NextResponse, NextRequest } from "next/server";
import { logger } from "@/lib/utils/logger";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { requireAdmin } from "@/lib/services/authService";
import { adminTimeSlotCreateSchema, adminTimeSlotDeleteSchema, adminTimeSlotUpdateSchema } from "@/lib/utils/validation";
import { listTimeSlotsAdmin, createTimeSlotAdmin, updateTimeSlotAdmin, deleteTimeSlotAdmin } from "@/lib/application/admin.service";

export async function GET() {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "timeSlots.GET" });

  try {
    const current = await requireAdmin();
    const slots = await listTimeSlotsAdmin({
      userId: current.user.id,
      role: current.profile!.role,
    });
    return NextResponse.json(slots);
  } catch (error) {
    log.error("GET /api/admin/time-slots failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function POST(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "timeSlots.POST" });

  try {
    const current = await requireAdmin();
    const body = await req.json();
    const input = adminTimeSlotCreateSchema.parse(body);
    await createTimeSlotAdmin(input, {
      userId: current.user.id,
      role: current.profile!.role,
    });
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    log.error("POST /api/admin/time-slots failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function PUT(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "timeSlots.PUT" });

  try {
    const current = await requireAdmin();
    const body = await req.json();
    const input = adminTimeSlotUpdateSchema.parse(body);
    await updateTimeSlotAdmin(input, {
      userId: current.user.id,
      role: current.profile!.role,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    log.error("PUT /api/admin/time-slots failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function DELETE(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "timeSlots.DELETE" });

  try {
    const current = await requireAdmin();
    const body = await req.json();
    const input = adminTimeSlotDeleteSchema.parse(body);
    await deleteTimeSlotAdmin(input.id, {
      userId: current.user.id,
      role: current.profile!.role,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    log.error("DELETE /api/admin/time-slots failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}