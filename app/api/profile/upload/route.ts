import { NextRequest, NextResponse } from "next/server"
import { requireCustomer } from "@/lib/services/authService"
import { createStorageRepository } from "@/lib/infra/supabase/storage.repo"
import { mapErrorToResponse } from "@/lib/utils/errorMapper"
import { logger } from "@/lib/utils/logger"
import {
  MAX_UPLOAD_SIZE_BYTES,
  ALLOWED_IMAGE_TYPES,
} from "@/lib/domain/upload.types"

const AVATAR_BUCKET = "avatar-uploads" as const

export async function POST(
  request: NextRequest
) {
  try {
    const response = NextResponse.next();
    const current = await requireCustomer(undefined, response)
    const formData = await request.formData()
    const file = formData.get("file")

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { success: false, error: { code: "MISSING_FILE", message: "No file provided." } },
        { status: 400 }
      )
    }

    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, error: { code: "FILE_TOO_LARGE", message: "File too large. Maximum 2MB." } },
        { status: 400 }
      )
    }

    if (!ALLOWED_IMAGE_TYPES.includes(
      file.type as typeof
        ALLOWED_IMAGE_TYPES[number]
    )) {
      return NextResponse.json(
        { success: false, error: { code: "INVALID_TYPE", message: "Invalid file type." } },
        { status: 400 }
      )
    }

    const ext = file.name.split('.').pop()
      ?? 'jpg'
    const filename =
      `avatar-${current.user.id}` 
      + `-${Date.now()}.${ext}` 

    const storageRepo =
      createStorageRepository()
    const buffer = await file.arrayBuffer()
    const url = await storageRepo
      .uploadFile(
        AVATAR_BUCKET,
        filename,
        buffer,
        file.type
      )

    return NextResponse.json(
      { url, filename,
        bucket: AVATAR_BUCKET },
      { status: 201, headers: response.headers }
    )
  } catch (error) {
    logger.error(
      "Avatar upload failed", error)
    const { status, body } =
      mapErrorToResponse(error)
    return NextResponse.json(
      body, { status })
  }
}
