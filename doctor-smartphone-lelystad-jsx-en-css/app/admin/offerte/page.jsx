export const dynamic = "force-dynamic"

import QuoteBuilder from "@/components/admin/quote-builder"
import AdminNav from "@/components/admin/admin-nav"
import { requireAdmin } from "@/lib/require-admin"

export const metadata = { title: "Admin Offerte" }

export default async function OffertePage() {
  await requireAdmin()
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <AdminNav />
      <QuoteBuilder />
    </div>
  )
}
