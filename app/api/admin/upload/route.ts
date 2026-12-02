import { randomUUID } from "crypto";
import { NextResponse, NextRequest } from "next/server";
import { logger } from "@/lib/utils/logger";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { requireAdmin } from "@/lib/services/authService";
import { createStorageRepository } from "@/lib/infra/supabase/storage.repo";
import {
  UploadBucket,
  UPLOAD_BUCKETS,
  MAX_UPLOAD_SIZE_BYTES,
  ALLOWED_IMAGE_TYPES,
} from "@/lib/domain/upload.types";
import { adminUploadSchema, adminUploadDeleteSchema } from "@/lib/utils/validation";

export async function POST(request: Request) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "admin.upload.POST" });

  try {
    const response = NextResponse.next();
    const current = await requireAdmin({ mode: "throw", route: "admin.upload.POST" }, response);

    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const bucket = formData.get("bucket") as string | null;
    const entityId = formData.get("entityId") as string | null;

    // Validate bucket with Zod
    const bucketParsed = adminUploadSchema.safeParse({ bucket });
    if (!bucketParsed.success) {
      return NextResponse.json(
        { success: false, error: { code: "INVALID_BUCKET", message: "Invalid or missing bucket" } },
        { status: 400 },
      );
    }

    if (!UPLOAD_BUCKETS.includes(bucketParsed.data.bucket as UploadBucket)) {
      return NextResponse.json(
        { success: false, error: { code: "INVALID_BUCKET", message: "Invalid bucket" } },
        { status: 400 },
      );
    }

    if (!file) {
      return NextResponse.json(
        { success: false, error: { code: "MISSING_FILE", message: "No file provided" } },
        { status: 400 },
      );
    }

    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, error: { code: "FILE_TOO_LARGE", message: "File too large. Maximum size is 2MB" } },
        { status: 400 },
      );
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type as "image/jpeg" | "image/png" | "image/webp" | "image/gif")) {
      return NextResponse.json(
        { success: false, error: { code: "INVALID_TYPE", message: "Invalid file type. Allowed: JPEG, PNG, WebP, GIF" } },
        { status: 400 },
      );
    }

    if (!entityId || entityId.trim() === "") {
      return NextResponse.json(
        { success: false, error: { code: "MISSING_ENTITY_ID", message: "Missing entityId" } },
        { status: 400 },
      );
    }

    const ext = file.type.split("/")[1]?.replace("jpeg", "jpg") ?? "jpg";
    const entityType = bucketParsed.data.bucket === "therapist-photos" ? "therapist" : bucketParsed.data.bucket === "avatar-uploads" ? "user" : "service";
    const filename = `${entityType}-${entityId.trim()}-${Date.now()}.${ext}`;

    const buffer = await file.arrayBuffer();
    const storageRepo = createStorageRepository();
    const url = await storageRepo.uploadFile(
      bucketParsed.data.bucket as UploadBucket,
      filename,
      buffer,
      file.type,
    );

    return NextResponse.json({ url, filename, bucket: bucketParsed.data.bucket }, { status: 201, headers: response.headers });
  } catch (error) {
    log.error("POST /api/admin/upload failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // Auth + admin check (same pattern as POST)
    const response = NextResponse.next();
    const current = await requireAdmin({ mode: "throw", route: "admin.upload.DELETE" }, response)

    const body = await request.json()
    const parsed = adminUploadDeleteSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: { code: "VALIDATION_ERROR", message: "Invalid input." } },
        { status: 400 }
      )
    }

    const storageRepo = createStorageRepository()
    // Extract filename from URL for deletion
    const urlParts = new URL(parsed.data.url).pathname.split('/')
    const filename = urlParts[urlParts.length - 1]
    await storageRepo.deleteFile(parsed.data.bucket, filename)

    return NextResponse.json({ success: true }, { headers: response.headers })

  } catch (error) {
    const { status, body } = mapErrorToResponse(error)
    return NextResponse.json(body, { status })
  }
}
