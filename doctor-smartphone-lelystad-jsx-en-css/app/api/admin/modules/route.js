export const dynamic = "force-dynamic"

import { NextResponse } from "next/server"
import { getModuleFlags } from "@/lib/modules"
import { getAdminSessionCookieName, verifyAdminSessionToken } from "@/lib/admin-session"
import { getSuperCookieName, verifySuperToken } from "@/lib/super-admin"

/** Welke modules aan staan, voor de adminnavigatie en het belletje. Alleen voor ingelogde beheerders. */
export async function GET(request) {
  const headers = { "Cache-Control": "no-store" }
  if (!verifyAdminSessionToken(request.cookies.get(getAdminSessionCookieName())?.value)) {
    return NextResponse.json({ error: "Niet ingelogd." }, { status: 401, headers })
  }
  const modules = await getModuleFlags()
  return NextResponse.json({ modules, super: verifySuperToken(request.cookies.get(getSuperCookieName())?.value) }, { headers })
}
