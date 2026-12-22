export const dynamic = "force-dynamic"

import { NextResponse } from "next/server"
import { allowAttempt, clientKey } from "@/lib/rate-limit"
import { getAdminSessionCookieName, verifyAdminSessionToken } from "@/lib/admin-session"
import { createSuperToken, getSuperCookieName, isSuperConfigured, superCookieOptions, verifySuperCredentials } from "@/lib/super-admin"

const headers = { "Cache-Control": "no-store" }

/** Tweede inlogstap voor de super-admin. Vereist de gewone admin-sessie, begrensd per IP-adres. */
export async function POST(request) {
  if (!isSuperConfigured()) return NextResponse.json({ error: "Niet beschikbaar." }, { status: 404, headers })
  if (!verifyAdminSessionToken(request.cookies.get(getAdminSessionCookieName())?.value)) {
    return NextResponse.json({ error: "Niet ingelogd." }, { status: 401, headers })
  }
  try {
    const allowed = await allowAttempt("super-login", clientKey(request), [
      { windowSeconds: 900, max: 5 },
      { windowSeconds: 86400, max: 20 },
    ])
    if (!allowed) return NextResponse.json({ error: "Te veel pogingen. Probeer het later opnieuw." }, { status: 429, headers })
  } catch {
    return NextResponse.json({ error: "Inloggen is nu niet mogelijk. Probeer het later opnieuw." }, { status: 503, headers })
  }

  const body = await request.json().catch(() => ({}))
  if (!verifySuperCredentials(body?.email, body?.password)) {
    return NextResponse.json({ error: "E-mailadres of wachtwoord klopt niet." }, { status: 401, headers })
  }
  const res = NextResponse.json({ ok: true }, { headers })
  res.cookies.set(getSuperCookieName(), createSuperToken(), superCookieOptions())
  return res
}
