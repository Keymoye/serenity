import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { logger } from "@/lib/utils/logger";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { listTherapistsForService } from "@/lib/application/service.service";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "services.[id].therapists.GET" });

  try {
    const { id } = await params;
    const therapists = await listTherapistsForService({ serviceId: id });
    return NextResponse.json(therapists);
  } catch (error) {
    log.error("GET /api/services/[id]/therapists failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}