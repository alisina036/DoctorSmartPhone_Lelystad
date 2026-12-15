export const dynamic = "force-dynamic"

import QuoteWorkspace from "@/components/admin/quote-workspace"
import AdminNav from "@/components/admin/admin-nav"
import { requireAdmin } from "@/lib/require-admin"
import { countNewRequests } from "@/app/admin/offerte/actions"

export const metadata = { title: "Admin Offerte" }

export default async function OffertePage() {
  await requireAdmin()
  const newRequests = await countNewRequests().catch(() => 0)
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <AdminNav />
      <QuoteWorkspace newRequests={newRequests} />
    </div>
  )
}
