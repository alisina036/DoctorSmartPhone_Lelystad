export const dynamic = "force-dynamic"

import { cookies } from "next/headers"
import AdminNav from "@/components/admin/admin-nav"
import SuperGate from "@/components/admin/super-gate"
import ModulesPanel from "@/components/admin/modules-panel"
import { requireAdmin } from "@/lib/require-admin"
import { MODULES } from "@/lib/module-registry"
import { getModuleFlags, getModuleSettingsMeta } from "@/lib/modules"
import { getSuperCookieName, isSuperConfigured, verifySuperToken } from "@/lib/super-admin"

export const metadata = { title: "Modules beheren" }

export default async function BeheerPage() {
  await requireAdmin()
  const shell = (children) => (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
      <AdminNav />
      {children}
    </div>
  )

  if (!isSuperConfigured()) {
    return shell(
      <div className="rounded-xl border border-border bg-card p-6">
        <h1 className="mb-2 text-xl font-bold">Modules beheren</h1>
        <p className="text-sm text-muted-foreground">
          Niet ingesteld. Zet SUPER_ADMIN_EMAIL en SUPER_ADMIN_PASSWORD_HASH in de omgevingsvariabelen (zie .env.example; de hash maak je met{" "}
          <code className="rounded bg-muted px-1">node scripts/hash-super-password.mjs</code>) en start de site opnieuw.
        </p>
      </div>,
    )
  }

  const store = await cookies()
  if (!verifySuperToken(store.get(getSuperCookieName())?.value)) return shell(<SuperGate />)

  const [flags, meta] = await Promise.all([getModuleFlags(), getModuleSettingsMeta().catch(() => ({ updatedAt: null }))])
  return shell(
    <ModulesPanel
      modules={MODULES.map(({ key, label, description, requires }) => ({ key, label, description, requires }))}
      initialFlags={flags}
      updatedAt={meta.updatedAt}
    />,
  )
}
