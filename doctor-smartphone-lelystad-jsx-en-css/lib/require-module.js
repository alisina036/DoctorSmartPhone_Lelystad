import { redirect } from "next/navigation"
import { requireAdmin } from "@/lib/require-admin"
import { isModuleEnabled } from "@/lib/modules"

/** Paginaguard (tweede slot naast de proxy): stuurt naar de uitleg-pagina als de module uit staat. */
export async function requireModule(key) {
  await requireAdmin()
  if (!(await isModuleEnabled(key))) redirect(`/admin/uitgeschakeld?module=${encodeURIComponent(key)}`)
}
