import { redirectTo } from "@/lib/redirect"
import { getAdminSessionCookieName, getAdminHintCookieName } from "@/lib/admin-session"

export async function GET(request) {
  const url = new URL(request.url)
  const redirect = url.searchParams.get("redirect") || "/admin"
  const safeRedirect = typeof redirect === "string" && (redirect === "/admin" || redirect.startsWith("/admin/")) ? redirect : "/admin"

  const res = redirectTo(safeRedirect, 302)
  res.cookies.set(getAdminSessionCookieName(), "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  })
  res.cookies.set(getAdminHintCookieName(), "", { sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 0 })
  return res
}
