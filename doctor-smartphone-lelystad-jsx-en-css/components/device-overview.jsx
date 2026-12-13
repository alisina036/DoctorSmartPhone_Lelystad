import Link from "next/link"
import { getBrands, getDevices } from "@/lib/catalog"
import { hasDatabase } from "@/lib/database"
import { mockBrands, mockDevices } from "@/lib/mock-data"
import BrandLogo from "@/components/brand-logo"

/** Alle merken met modellen van één categorie, elk met een link naar de prijslijst. */
export default async function DeviceOverview({ type, title }) {
  let brands = mockBrands
  let devices = mockDevices
  if (hasDatabase()) {
    ;[brands, devices] = await Promise.all([getBrands(), getDevices()])
  }
  const counts = new Map()
  for (const device of devices) {
    if (device.type === type) counts.set(device.brandId, (counts.get(device.brandId) || 0) + 1)
  }
  const query = type === "phone" ? "" : `?type=${type}`

  return (
    <section className="py-12 bg-muted min-h-[50vh]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-4xl font-bold mb-8">{title}</h1>
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {brands
            .filter((brand) => counts.has(brand.id))
            .map((brand) => (
              <li key={brand.id}>
                <Link
                  href={`/reparatie/${encodeURIComponent(brand.id)}${query}`}
                  className="block rounded-xl border bg-white p-6 hover:border-primary hover:bg-brand-tint"
                >
                  <BrandLogo brand={brand} className="mb-4 h-10 w-24 text-foreground" />
                  <span className="block text-lg font-semibold">{brand.name}</span>
                  <span className="text-sm text-muted-foreground">{counts.get(brand.id)} modellen</span>
                </Link>
              </li>
            ))}
        </ul>
      </div>
    </section>
  )
}
