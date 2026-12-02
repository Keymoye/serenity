import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { logger } from "@/lib/utils/logger";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { requireAdmin } from "@/lib/services/authService";
import { listMessagesAdmin, toggleMessageReadAdmin } from "@/lib/application/admin.service";
import { z } from "zod";

const ToggleReadSchema = z.object({
  id: z.string().min(1),
  is_read: z.boolean(),
});

export async function GET() {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.messages.GET" });

  try {
    const response = NextResponse.next();
    const current = await requireAdmin(undefined, response);

    const messages = await listMessagesAdmin({ userId: current.user.id, role: current.profile!.role });
    return NextResponse.json(messages ?? [], { headers: response.headers });
  } catch (error) {
    log.error("GET /api/admin/messages failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function PUT(req: Request) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.messages.PUT" });

  try {
    const response = NextResponse.next();
    const current = await requireAdmin(undefined, response);

    const body = await req.json();
    const parsed = ToggleReadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input." } },
        { status: 400 },
      );
    }

    await toggleMessageReadAdmin(
      { messageId: parsed.data.id, isRead: parsed.data.is_read },
      { userId: current.user.id, role: current.profile!.role },
    );

    return NextResponse.json({ success: true }, { headers: response.headers });
  } catch (error) {
    log.error("PUT /api/admin/messages failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

