import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server"
import { requireCustomer } from "@/lib/services/authService"
import { createStorageRepository } from "@/lib/infra/supabase/storage.repo"
import { mapErrorToResponse } from "@/lib/utils/errorMapper"
import { logger } from "@/lib/utils/logger"
import {
  MAX_UPLOAD_SIZE_BYTES,
  ALLOWED_IMAGE_TYPES,
} from "@/lib/domain/upload.types"

export async function POST(req: NextRequest) {
  const correlationId = randomUUID()
  const log = logger.withContext({ correlationId, route: "upload.POST" })

  try {
    await requireCustomer()
    const formData = await req.formData()
    const file = formData.get("file") as File
    const bucket = formData.get("bucket") as string

    if (!file || !bucket) {
      return NextResponse.json({ error: "Missing file or bucket" }, { status: 400 })
    }

    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      return NextResponse.json({ error: "File too large" }, { status: 400 })
    }

    if (!ALLOWED_IMAGE_TYPES.includes(file.type as (typeof ALLOWED_IMAGE_TYPES)[number])) {
      return NextResponse.json({ error: "Invalid file type" }, { status: 400 })
    }

    const bytes = await file.arrayBuffer()
    const repo = createStorageRepository()
    const url = await repo.upload(bucket as import("@/lib/domain/upload.types").UploadBucket, file.name, bytes, file.type)

    return NextResponse.json({ url }, { status: 201 })
  } catch (error) {
    log.error("POST /api/profile/upload failed", error)
    const { status, body } = mapErrorToResponse(error)
    return NextResponse.json(body, { status })
  }
}