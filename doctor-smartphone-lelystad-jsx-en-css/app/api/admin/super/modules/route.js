export const dynamic = "force-dynamic"

import { NextResponse } from "next/server"
import { MODULES } from "@/lib/module-registry"
import { clearModuleCache, getModuleFlags, getModuleSettingsMeta, saveModuleFlags } from "@/lib/modules"
import { superGuard } from "@/lib/super-admin"

const headers = { "Cache-Control": "no-store" }

async function snapshot() {
  const [flags, meta] = await Promise.all([getModuleFlags(), getModuleSettingsMeta().catch(() => ({ updatedAt: null, updatedBy: "" }))])
  return { flags, ...meta }
}

// GET: huidige stand. Alleen super-admin.
export async function GET(request) {
  const denied = superGuard(request)
  if (denied) return denied
  return NextResponse.json({ modules: MODULES.map(({ key, label, description, requires }) => ({ key, label, description, requires })), ...(await snapshot()) }, { headers })
}

// PUT { flags }: opslaan. De cache wordt meteen bijgewerkt, dus de wijziging werkt direct door.
export async function PUT(request) {
  const denied = superGuard(request)
  if (denied) return denied
  const body = await request.json().catch(() => ({}))
  if (!body || typeof body.flags !== "object" || body.flags === null) {
    return NextResponse.json({ error: "Ongeldige invoer." }, { status: 400, headers })
  }
  try {
    await saveModuleFlags(body.flags, "super-admin")
    return NextResponse.json(await snapshot(), { headers })
  } catch (error) {
    console.error("Modules opslaan mislukt:", error?.message)
    return NextResponse.json({ error: error?.message || "Opslaan is mislukt." }, { status: 500, headers })
  }
}

// POST { action: "refresh" }: cache legen en opnieuw uit de database lezen.
export async function POST(request) {
  const denied = superGuard(request)
  if (denied) return denied
  clearModuleCache()
  return NextResponse.json(await snapshot(), { headers })
}
