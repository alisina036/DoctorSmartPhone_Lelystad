export const dynamic = "force-dynamic"

import Link from "next/link"
import { notFound } from "next/navigation"
import { CalendarCheck, Phone } from "lucide-react"
import DeviceSelector from "@/components/ui/device-selector"
import PriceAccordion from "@/components/price-accordion"
import { getBrandCatalog } from "@/lib/brand-catalog"
import { siteConfig, telHref, whatsappHref } from "@/config/siteConfig"

const TYPES = ["phone", "tablet", "laptop"]

export async function generateMetadata({ params }) {
  const merk = decodeURIComponent((await params).merk)
  const catalog = await getBrandCatalog(merk)
  if (!catalog) return { title: "Reparatie" }
  return {
    title: `${catalog.brand.name} reparatie`,
    description: `Prijzen voor ${catalog.brand.name} reparaties bij ${siteConfig.name} in ${siteConfig.address.city}.`,
  }
}

export default async function BrandRepairPage({ params, searchParams }) {
  const merk = decodeURIComponent((await params).merk)
  const { type } = await searchParams
  const catalog = await getBrandCatalog(merk, TYPES.includes(type) ? type : undefined)
  if (!catalog) notFound()

  const { brand, devices } = catalog

  return (
    <div>
      <section className="bg-gradient-to-br from-primary to-primary-dark text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="text-4xl md:text-5xl font-bold mb-3">{brand.name} reparatie</h1>
          <p className="text-lg text-primary-light">Kies je model en bekijk direct de prijzen.</p>
        </div>
      </section>

      <section className="py-12 bg-muted">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_20rem] gap-8 items-start">
          <div className="space-y-3">
            {devices.length === 0 && (
              <p className="rounded-xl border bg-white p-6 text-muted-foreground">
                Er staan nog geen {brand.name} modellen online. Bel of app ons, we helpen je graag.
              </p>
            )}
            {devices.map((device) => (
              <PriceAccordion key={device.id} device={device} />
            ))}
          </div>

          <aside className="lg:sticky lg:top-24 rounded-xl border bg-white p-6 space-y-3">
            <h2 className="text-lg font-bold">Direct hulp nodig?</h2>
            <a
              href={telHref}
              className="flex items-center justify-center gap-2 rounded-lg bg-green-700 px-4 py-3 font-semibold text-white hover:bg-green-800"
            >
              <Phone className="w-5 h-5" />
              {siteConfig.phone.display}
            </a>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 rounded-lg bg-[#25D366] px-4 py-3 font-semibold text-gray-900 hover:bg-[#1fb857]"
            >
              WhatsApp {siteConfig.whatsapp.display}
            </a>
            <p className="text-center text-xs text-muted-foreground">{siteConfig.whatsapp.note}</p>
            <Link
              href="/contact"
              className="flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-4 font-bold text-white hover:bg-primary-dark"
            >
              <CalendarCheck className="w-5 h-5" />
              Reparatie aanvragen
            </Link>
          </aside>
        </div>
      </section>

      <DeviceSelector initialBrandId={brand.id} />
    </div>
  )
}
