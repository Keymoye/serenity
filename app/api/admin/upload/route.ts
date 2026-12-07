import { randomUUID } from "crypto";
import { NextResponse, NextRequest } from "next/server";
import { logger } from "@/lib/utils/logger";
import { mapErrorToResponse } from "@/lib/utils/errorMapper";
import { requireAdmin } from "@/lib/services/authService";
import { createStorageRepository } from "@/lib/infra/supabase/storage.repo";
import {
  UploadBucket,
  UPLOAD_BUCKETS,
} from "@/lib/domain/upload.types";

export async function POST(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "upload.POST" });

  try {
    await requireAdmin();
    const formData = await req.formData();
    const file = formData.get("file") as File;
    const bucket = formData.get("bucket") as UploadBucket;

    if (!file || !bucket) {
      return NextResponse.json({ error: "Missing file or bucket" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const repo = createStorageRepository();
    const url = await repo.upload(bucket, file.name, bytes, file.type);

    return NextResponse.json({ url }, { status: 201 });
  } catch (error) {
    log.error("POST /api/admin/upload failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}

export async function DELETE(req: NextRequest) {
  const correlationId = randomUUID();
  const log = logger.withContext({ correlationId, route: "upload.DELETE" });

  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const bucket = searchParams.get("bucket") as UploadBucket;
    const path = searchParams.get("path");

    if (!bucket || !path) {
      return NextResponse.json({ error: "Missing bucket or path" }, { status: 400 });
    }

    const repo = createStorageRepository();
    await repo.delete(bucket, path);

    return NextResponse.json({ success: true });
  } catch (error) {
    log.error("DELETE /api/admin/upload failed", error);
    const { status, body } = mapErrorToResponse(error);
    return NextResponse.json(body, { status });
  }
}