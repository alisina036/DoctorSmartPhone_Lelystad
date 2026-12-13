export const dynamic = "force-dynamic"

import InvoiceAdminPage from "@/components/admin/invoice-admin-page"
import { requireAdmin } from "@/lib/require-admin"

export const metadata = {
  title: "Admin Facturen",
}

export default async function AdminFacturenPage() {
  await requireAdmin()

  return <InvoiceAdminPage />
}
