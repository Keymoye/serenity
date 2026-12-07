import { randomUUID } from "crypto";
import { NextResponse, NextRequest } from "next/server";
import { logger } from "@/lib/utils/logger";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { requireAdmin } from "@/lib/services/authService";
import {
  createServiceAdmin,
  updateServiceAdmin,
  deleteServiceAdmin,
} from "@/lib/application/admin.service";
import { createServiceRepository } from "@/lib/infra/supabase/service.repo";
import { adminServiceSchema } from "@/lib/utils/validation";
import { adminServiceUpdateSchema } from "@/lib/domain/admin.types";
import { assignTherapistsToServiceAdmin, listAllTherapistsForAssignment } from "@/lib/application/admin.service";

export async function GET(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.services.GET" });

  try {
    const current = await requireAdmin();
    const { searchParams } = new URL(req.url);

    if (searchParams.get("forAssignment") === "true") {
      const therapists = await listAllTherapistsForAssignment({
        userId: current.user.id,
        role: current.profile!.role,
      });
      return NextResponse.json({ therapists });
    }

    const repo = createServiceRepository();
    const services = await repo.listAllServicesWithFirstImage();
    return NextResponse.json(services);
  } catch (error) {
    log.error("GET /api/admin/services failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function POST(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.services.POST" });

  try {
    const current = await requireAdmin();
    const body = await req.json();
    const input = adminServiceSchema.parse(body);
    const service = await createServiceAdmin(input, {
      userId: current.user.id,
      role: current.profile!.role,
    });
    if (body.therapistIds) {
      await assignTherapistsToServiceAdmin(
        service.id,
        body.therapistIds,
        { userId: current.user.id, role: current.profile!.role },
      );
    }
    return NextResponse.json(service, { status: 201 });
  } catch (error) {
    log.error("POST /api/admin/services failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function PUT(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.services.PUT" });

  try {
    const current = await requireAdmin();
    const body = await req.json();
    const { id, ...input } = adminServiceUpdateSchema.parse(body);
    const service = await updateServiceAdmin(id, input, {
      userId: current.user.id,
      role: current.profile!.role,
    });
    return NextResponse.json(service);
  } catch (error) {
    log.error("PUT /api/admin/services failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function DELETE(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.services.DELETE" });

  try {
    const current = await requireAdmin();
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Missing service id" }, { status: 400 });
    }
    await deleteServiceAdmin(id, {
      userId: current.user.id,
      role: current.profile!.role,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    log.error("DELETE /api/admin/services failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}