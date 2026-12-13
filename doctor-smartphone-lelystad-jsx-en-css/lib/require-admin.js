import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { getAdminSessionCookieName, verifyAdminSessionToken } from "@/lib/admin-session"

/** Gebruik bovenaan elke server action en admin-pagina. */
export async function requireAdmin() {
  const store = await cookies()
  if (!verifyAdminSessionToken(store.get(getAdminSessionCookieName())?.value)) redirect("/admin")
}
