import { NextResponse } from "next/server"
import { publicOrigin } from "@/lib/redirect"
import { getAdminSessionCookieName, verifyAdminSessionToken } from "@/lib/admin-session"
import { moduleByKey, moduleForPath } from "@/lib/module-registry"

// Wat bezoekers zonder inloggen mogen. Al het andere onder /api vereist een admin-sessie.
const PUBLIC_GET = ["catalog", "brands", "devices", "repairs", "repair-types", "hero-carousel", "vitrine-items", "google-reviews"]

function isPublicApi(pathname, method) {
  const route = pathname.replace(/^\/api\//, "").replace(/\/$/, "")
  if (route === "admin/login" || route === "admin/logout") return true
  if (route === "appointments") return method === "POST"
  if (route === "quote-requests") return method === "POST"
  return (method === "GET" || method === "HEAD") && PUBLIC_GET.includes(route)
}

export async function proxy(request) {
  const { pathname } = request.nextUrl
  const hasSession = verifyAdminSessionToken(request.cookies.get(getAdminSessionCookieName())?.value)
  const isApi = pathname.startsWith("/api/")

  // Uitgeschakelde modules (beheer: /admin/beheer): geen toegang tot de pagina's én de bijbehorende API's.
  // Alleen paden die bij een module horen kosten een (gecachete) opzoeking; de rest van de site merkt er niets van.
  const moduleKey = moduleForPath(pathname)
  if (moduleKey && (isApi || hasSession)) {
    const { getModuleFlags } = await import("@/lib/modules")
    const flags = await getModuleFlags()
    if (flags[moduleKey] === false) {
      const blocked = moduleByKey(moduleKey)?.blockedMessage || "Deze module is uitgeschakeld."
      if (isApi || !["GET", "HEAD"].includes(request.method)) {
        return NextResponse.json({ error: blocked, module: moduleKey }, { status: 403, headers: { "Cache-Control": "no-store" } })
      }
      return NextResponse.redirect(new URL(`/admin/uitgeschakeld?module=${moduleKey}`, publicOrigin(request)), 307)
    }
  }

  if (hasSession) return NextResponse.next()

  if (isApi) {
    if (isPublicApi(pathname, request.method)) return NextResponse.next()
    return NextResponse.json({ error: "Niet ingelogd." }, { status: 401 })
  }

  // /admin zelf toont het inlogformulier; alle onderliggende pagina's sturen daarheen.
  if (pathname === "/admin") return NextResponse.next()
  return NextResponse.redirect(new URL("/admin", publicOrigin(request)), 307)
}

export const config = {
  matcher: ["/admin/:path*", "/api/:path*", "/database"],
}
