import { NextResponse } from "next/server"

/**
 * Redirect met een relatief pad in de Location-header. Achter een reverse proxy (Coolify/Traefik, Netlify)
 * kent Next.js alleen het interne adres (0.0.0.0:3000 of localhost); een absolute URL uit request.url
 * stuurt de bezoeker dan naar localhost. De browser lost een relatief pad zelf op tegen het juiste domein.
 */
export function redirectTo(path, status = 303) {
  const safe = typeof path === "string" && path.startsWith("/") && !path.startsWith("//") ? path : "/admin"
  return new NextResponse(null, { status, headers: { Location: safe } })
}

/**
 * Het publieke adres van de site, ook achter een reverse proxy: x-forwarded-proto/-host eerst, dan de Host-header,
 * en pas als laatste het adres dat Next.js zelf ziet. Nodig waar Next.js een absolute URL eist (de proxy).
 */
export function publicOrigin(request) {
  const first = (v) => String(v || "").split(",")[0].trim()
  const host = first(request.headers.get("x-forwarded-host")) || first(request.headers.get("host"))
  if (!host || /^(0\.0\.0\.0|\[::\])(:|$)/.test(host)) return request.nextUrl.origin
  const proto = first(request.headers.get("x-forwarded-proto")) || request.nextUrl.protocol.replace(":", "")
  return `${proto === "http" || proto === "https" ? proto : "https"}://${host}`
}
