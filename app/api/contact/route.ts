import { randomUUID } from "crypto";
import { NextResponse, NextRequest } from "next/server";
import {
  contactFormSchema,
  type ContactFormInput,
} from "@/lib/utils/validation";
import { logger } from "@/lib/utils/logger";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { submitContactMessage } from "@/lib/application/contact.service";

export async function POST(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "contact.POST" });

  try {
    const body = await req.json();
    const input = contactFormSchema.parse(body);
    await submitContactMessage(input, { ipAddress: "0.0.0.0" });
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    log.error("POST /api/contact failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}