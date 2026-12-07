import { randomUUID } from "crypto";
import { NextResponse, NextRequest } from "next/server";
import { logger } from "@/lib/utils/logger";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { requireAdmin } from "@/lib/services/authService";
import {
  listAdminBookingRows,
  updateBookingStatusAdmin,
  deleteBookingAdmin,
} from "@/lib/application/admin.service";

export async function GET(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.bookings.GET" });

  try {
    const current = await requireAdmin();
    const { searchParams } = new URL(req.url);
    const rows = await listAdminBookingRows({
      userId: current.user.id,
      role: current.profile!.role,
    });

    // Date filters
    let filtered = rows;
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");
    if (startDate) {
      filtered = filtered.filter((r) => r.created_at && r.created_at >= startDate);
    }
    if (endDate) {
      filtered = filtered.filter((r) => r.created_at && r.created_at <= endDate);
    }

    // Pagination
    const limit = searchParams.get("limit");
    const offset = searchParams.get("offset");
    let paginated = filtered;
    if (offset) paginated = paginated.slice(Number(offset));
    if (limit) paginated = paginated.slice(0, Number(limit));

    return NextResponse.json(paginated);
  } catch (error) {
    log.error("GET /api/admin/bookings failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function PUT(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.bookings.PATCH" });

  try {
    const current = await requireAdmin();
    const body = await req.json();
    await updateBookingStatusAdmin(body, {
      userId: current.user.id,
      role: current.profile!.role,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    log.error("PATCH /api/admin/bookings failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function DELETE(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.bookings.DELETE" });

  try {
    const current = await requireAdmin();
    const body = await req.json();
    const id = body.bookingId;
    if (!id) {
      return NextResponse.json({ error: "Missing booking id" }, { status: 400 });
    }
    await deleteBookingAdmin(id, {
      userId: current.user.id,
      role: current.profile!.role,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    log.error("DELETE /api/admin/bookings failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}