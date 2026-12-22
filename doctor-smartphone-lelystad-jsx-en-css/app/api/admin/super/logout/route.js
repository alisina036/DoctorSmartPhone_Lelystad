export const dynamic = "force-dynamic"

import { NextResponse } from "next/server"
import { getSuperCookieName, superCookieOptions } from "@/lib/super-admin"

export async function POST() {
  const res = NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } })
  res.cookies.set(getSuperCookieName(), "", superCookieOptions(0))
  return res
}
