import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import { logger } from '@/lib/utils/logger'
import { mapErrorToResponse } from '@/lib/utils/errorMapper'
import { requireAdmin } from '@/lib/services/authService'
import { getPublicSiteSettings, updateSiteSettingsAdmin } from '@/lib/application/siteSettings.service'

export async function GET() {
  const correlationId = randomUUID()
  const log = logger.withContext({ correlationId, route: "settings.get" })

  try {
    await requireAdmin()
    const settings = await getPublicSiteSettings()
    return NextResponse.json({ settings })
  } catch (error) {
    log.error("GET /api/settings failed", error)
    const { status, body } = mapErrorToResponse(error)
    return NextResponse.json(body, { status })
  }
}

export async function PUT(req: NextRequest) {
  const correlationId = randomUUID()
  const log = logger.withContext({ correlationId, route: "settings.put" })

  try {
    const current = await requireAdmin()
    const body = await req.json()
    const allowed: Record<string, unknown> = {};
    for (const key of ["spa_name", "contact_email", "opening_hours"]) {
      if (key in body) allowed[key] = body[key];
    }
    if (Object.keys(allowed).length === 0) {
      return NextResponse.json({ error: "No valid fields provided" }, { status: 400 });
    }
    const updated = await updateSiteSettingsAdmin(allowed);
    return NextResponse.json({ settings: updated })
  } catch (error) {
    log.error("PUT /api/settings failed", error)
    const { status, body } = mapErrorToResponse(error)
    return NextResponse.json(body, { status })
  }
}