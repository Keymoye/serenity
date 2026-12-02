import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/services/authService";
import {
  addServiceImageAdmin,
  deleteServiceImageAdmin,
  listServiceImagesAdmin,
} from "@/lib/application/admin.service";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { serviceImageAddSchema, serviceImageDeleteSchema } from "@/lib/utils/validation";
import { toServiceId } from "@/lib/domain/brand";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const response = NextResponse.next();
    const current = await requireAdmin({ mode: "throw", route: "admin.serviceImages" }, response);
    const context = { userId: current.user.id, role: current.profile!.role };
    const images = await listServiceImagesAdmin(id, context);
    return NextResponse.json({ images }, { headers: response.headers });
  } catch (error) {
    const { status: errStatus, body: errBody } = mapErrorToResponse(error);
    return NextResponse.json(errBody, { status: errStatus });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const response = NextResponse.next();
    const current = await requireAdmin({ mode: "throw", route: "admin.serviceImages" }, response);
    const context = { userId: current.user.id, role: current.profile!.role };
    const body = await request.json();
    const parsed = serviceImageAddSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input." } },
        { status: 400 }
      );
    }
    const image = await addServiceImageAdmin(
      { service_id: toServiceId(id), image_url: parsed.data.image_url, sort_order: parsed.data.sort_order || undefined },
      context
    );
    return NextResponse.json({ image }, { status: 201, headers: response.headers });
  } catch (error) {
    const { status: errStatus, body: errBody } = mapErrorToResponse(error);
    return NextResponse.json(errBody, { status: errStatus });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const response = NextResponse.next();
    const current = await requireAdmin({ mode: "throw", route: "admin.serviceImages" }, response);
    const context = { userId: current.user.id, role: current.profile!.role };
    const body = await request.json();
    const parsed = serviceImageDeleteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input." } },
        { status: 400 }
      );
    }
    await deleteServiceImageAdmin(parsed.data.image_id, id, context);
    return NextResponse.json({ success: true }, { headers: response.headers });
  } catch (error) {
    const { status: errStatus, body: errBody } = mapErrorToResponse(error);
    return NextResponse.json(errBody, { status: errStatus });
  }
}