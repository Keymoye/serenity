import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { logger } from "@/lib/utils/logger";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { requireAdmin } from "@/lib/services/authService";
import {
  addServiceImageAdmin,
  deleteServiceImageAdmin,
  listServiceImagesAdmin,
} from "@/lib/application/admin.service";
import { serviceImageAddSchema, serviceImageDeleteSchema } from "@/lib/utils/validation";
import { toServiceId } from "@/lib/domain/brand";

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.serviceImages.GET" });

  try {
    const current = await requireAdmin();
    const { id } = await params;
    const images = await listServiceImagesAdmin(id, {
      userId: current.user.id,
      role: current.profile!.role,
    });
    return NextResponse.json({ images });
  } catch (error) {
    log.error("GET /api/admin/services/[id]/images failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.serviceImages.POST" });

  try {
    const current = await requireAdmin();
    const { id } = await params;
    const body = await req.json();
    const input = serviceImageAddSchema.parse(body);
const image = await addServiceImageAdmin(
      {
        service_id: toServiceId(id),
        image_url: input.image_url,
        ...(input.sort_order != null ? { sort_order: input.sort_order } : {}),
      },
      { userId: current.user.id, role: current.profile!.role },
    );
    return NextResponse.json(image, { status: 201 });
  } catch (error) {
    log.error("POST /api/admin/services/[id]/images failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.serviceImages.DELETE" });

  try {
    const current = await requireAdmin();
    const { id } = await params;
    const body = await req.json();
    const input = serviceImageDeleteSchema.parse(body);
    await deleteServiceImageAdmin(input.image_id, id, {
      userId: current.user.id,
      role: current.profile!.role,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    log.error("DELETE /api/admin/services/[id]/images failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}