export const dynamic = "force-dynamic"

import connectDB from "@/lib/mongodb"
import { Product } from "@/lib/models/Product"
import SalesAdminPage from "@/components/admin/sales-admin-page"
import { hasDatabase } from '@/lib/database'
import { requireAdmin } from "@/lib/require-admin"

export const metadata = {
  title: "Admin Verkoop",
}

export default async function AdminVerkoopPage() {
  await requireAdmin()

  let products = []
  let dbError = false

  if (hasDatabase()) try {
    await connectDB()
    products = await Product.find({}).sort({ name: 1 }).lean()
    products = JSON.parse(JSON.stringify(products))
  } catch (e) {
    console.error("Database verbinding mislukt in AdminVerkoopPage:", e)
    dbError = true
  }

  if (dbError) {
    return (
      <div className="min-h-screen bg-gray-100 py-8">
        <div className="max-w-7xl mx-auto px-4">
          <div className="bg-white border rounded-xl p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-bold mb-2">✅ Admin Dashboard</h1>
                <p className="text-gray-600">Verkoop</p>
              </div>
              <a
                href="/api/admin/logout?redirect=/admin/verkoop"
                className="inline-flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-md"
              >
                Uitloggen
              </a>
            </div>

            <div className="text-sm bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded">
              Kan geen verbinding maken met MongoDB. Controleer Atlas IP whitelist of je MONGODB_URI.
            </div>
            <div className="mt-4">
              <a href="/admin" className="underline text-sm text-gray-700">
                Terug naar Admin
              </a>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return <SalesAdminPage initialProducts={products} />
}
