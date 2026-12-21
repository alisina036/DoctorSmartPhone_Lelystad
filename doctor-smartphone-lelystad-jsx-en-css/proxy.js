import { NextResponse } from "next/server"
import { publicOrigin } from "@/lib/redirect"
import { getAdminSessionCookieName, verifyAdminSessionToken } from "@/lib/admin-session"

// Wat bezoekers zonder inloggen mogen. Al het andere onder /api vereist een admin-sessie.
const PUBLIC_GET = ["catalog", "brands", "devices", "repairs", "repair-types", "hero-carousel", "vitrine-items", "google-reviews"]

function isPublicApi(pathname, method) {
  const route = pathname.replace(/^\/api\//, "").replace(/\/$/, "")
  if (route === "admin/login" || route === "admin/logout") return true
  if (route === "appointments") return method === "POST"
  if (route === "quote-requests") return method === "POST"
  return (method === "GET" || method === "HEAD") && PUBLIC_GET.includes(route)
}

export function proxy(request) {
  const { pathname } = request.nextUrl
  if (verifyAdminSessionToken(request.cookies.get(getAdminSessionCookieName())?.value)) return NextResponse.next()

  if (pathname.startsWith("/api/")) {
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
