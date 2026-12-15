export const dynamic = "force-dynamic"

import RepairWorkspace from "@/components/admin/repair-workspace"
import AdminNav from "@/components/admin/admin-nav"
import { requireAdmin } from "@/lib/require-admin"
import { countTickets } from "@/app/admin/werkplaats/actions"

export const metadata = { title: "Admin Werkplaats" }

export default async function WerkplaatsPage() {
  await requireAdmin()
  const counts = await countTickets().catch(() => ({ open: 0, ready: 0 }))
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <AdminNav />
      <RepairWorkspace counts={counts} />
    </div>
  )
}
