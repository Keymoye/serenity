import { randomUUID } from "crypto";
import { NextResponse, NextRequest } from "next/server";
import { logger } from "@/lib/utils/logger";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { requireAdmin } from "@/lib/services/authService";
import {
  listTherapistsAdmin,
  createTherapistAdmin,
  updateTherapistAdmin,
  deleteTherapistAdmin,
  assignServicesToTherapistAdmin,
  listAllServicesForAssignment,
} from "@/lib/application/admin.service";
import { adminTherapistSchema } from "@/lib/utils/validation";
import { adminTherapistUpdateSchema } from "@/lib/domain/admin.types";
import { z } from "zod";

const adminTherapistDeleteSchema = z.object({
  id: z.string().min(1, "Therapist ID is required."),
});

export async function GET(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.therapists.GET" });

  try {
    const current = await requireAdmin();
    const { searchParams } = new URL(req.url);

    if (searchParams.get("forAssignment") === "true") {
      const services = await listAllServicesForAssignment({
        userId: current.user.id,
        role: current.profile!.role,
      });
      return NextResponse.json({ services });
    }

    const therapists = await listTherapistsAdmin({
      userId: current.user.id,
      role: current.profile!.role,
    });
    return NextResponse.json(therapists);
  } catch (error) {
    log.error("GET /api/admin/therapists failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function POST(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.therapists.POST" });

  try {
    const current = await requireAdmin();
    const body = await req.json();
    const input = adminTherapistSchema.parse(body);
    const therapist = await createTherapistAdmin(input, {
      userId: current.user.id,
      role: current.profile!.role,
    });
    if (body.serviceIds) {
      await assignServicesToTherapistAdmin(
        therapist.id,
        body.serviceIds,
        { userId: current.user.id, role: current.profile!.role },
      );
    }
    return NextResponse.json(therapist, { status: 201 });
  } catch (error) {
    log.error("POST /api/admin/therapists failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function PUT(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.therapists.PUT" });

  try {
    const current = await requireAdmin();
    const body = await req.json();
    const { id, ...input } = adminTherapistUpdateSchema.parse(body);
    const therapist = await updateTherapistAdmin(id, input, {
      userId: current.user.id,
      role: current.profile!.role,
    });
    return NextResponse.json(therapist);
  } catch (error) {
    log.error("PUT /api/admin/therapists failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function DELETE(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.therapists.DELETE" });

  try {
    const current = await requireAdmin();
    const body = await req.json();
    const { id } = adminTherapistDeleteSchema.parse(body);
    await deleteTherapistAdmin(id, {
      userId: current.user.id,
      role: current.profile!.role,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    log.error("DELETE /api/admin/therapists failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}