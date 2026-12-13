"use client"

import Link from "next/link"
import { useEffect, useState, useSyncExternalStore } from "react"
import BrandLogo from "@/components/brand-logo"
import { ChevronDown } from "lucide-react"
import { fetchCatalog } from "@/lib/catalog-client"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

const CATEGORIES = [
  { type: "phone", label: "Telefoon Reparatie", section: "Telefoon", always: true },
  { type: "tablet", label: "Tablet Reparatie", section: "iPad/Tablet" },
  { type: "laptop", label: "Laptop Reparatie", section: "Laptop" },
]

const collator = new Intl.Collator("nl", { sensitivity: "base" })

/** Merken per categorie uit MongoDB: op basis van hun toestellen, of hun type als er nog geen toestellen zijn. */
export function useRepairMenu() {
  const [menu, setMenu] = useState(() => CATEGORIES.filter((c) => c.always).map((c) => ({ ...c, brands: [] })))

  useEffect(() => {
    const load = async () => {
      try {
        const [brands, devices] = await Promise.all(
          ["/api/brands", "/api/devices"].map(fetchCatalog),
        )
        if (!Array.isArray(brands) || !Array.isArray(devices)) return
        const sorted = [...brands].sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || collator.compare(a.name, b.name))
        const hasDevices = new Set(devices.map((d) => d.brandId))
        setMenu(
          CATEGORIES.map((category) => ({
            ...category,
            brands: sorted.filter((brand) =>
              hasDevices.has(brand.id)
                ? devices.some((d) => d.brandId === brand.id && d.type === category.type)
                : (brand.sectionId || "Telefoon") === category.section,
            ),
          }))
            // Merken die bij deze categorie horen (iPad, Galaxy Tab) eerst.
            .map((category) => ({
              ...category,
              brands: category.brands.sort(
                (a, b) => Number(b.sectionId === category.section) - Number(a.sectionId === category.section),
              ),
            }))
            .filter((category) => category.always || category.brands.length > 0),
        )
      } catch (error) {
        console.error("Merkenmenu laden mislukt:", error)
      }
    }
    load()
  }, [])

  return menu
}

const brandHref = (brand, type) =>
  `/reparatie/${encodeURIComponent(brand.id)}${type === "phone" ? "" : `?type=${type}`}`

const TRIGGER =
  "group flex items-center gap-1 whitespace-nowrap rounded text-foreground outline-none hover:text-primary data-[state=open]:text-primary focus-visible:ring-2 focus-visible:ring-ring"

const useMounted = () => useSyncExternalStore(() => () => {}, () => true, () => false)

export function DesktopRepairMenu({ menu }) {
  // Radix maakt id's die tussen server en browser kunnen verschillen. Daarom staat er tot na het
  // laden een gewone knop met hetzelfde uiterlijk.
  const mounted = useMounted()

  return menu.map((category) => {
    const label = (
      <>
        {category.label}
        <ChevronDown className="h-4 w-4 transition-transform group-data-[state=open]:rotate-180" />
      </>
    )
    if (!mounted) {
      return (
        <button key={category.type} type="button" className={TRIGGER}>
          {label}
        </button>
      )
    }
    const wide = category.brands.length > 6
    return (
      <DropdownMenu key={category.type} modal={false}>
        <DropdownMenuTrigger className={TRIGGER}>{label}</DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          sideOffset={12}
          className={`rounded-xl border-border p-2 shadow-lg ${wide ? "grid w-[30rem] grid-cols-2 gap-x-1" : "w-64"}`}
        >
          {category.brands.length === 0 && <p className="px-3 py-2 text-sm text-muted-foreground">Nog geen merken</p>}
          {category.brands.map((brand) => (
            <DropdownMenuItem key={brand.id} asChild className="cursor-pointer gap-3 rounded-lg px-3 py-2 focus:bg-brand-tint focus:text-primary">
              <Link href={brandHref(brand, category.type)}>
                <BrandLogo brand={brand} className="h-5 w-12 text-foreground" />
                {brand.name}
              </Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    )
  })
}

export function MobileRepairMenu({ menu, onNavigate }) {
  return menu.map((category) => (
    <details key={category.type} className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between py-2 text-foreground [&::-webkit-details-marker]:hidden">
        {category.label}
        <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
      </summary>
      <div className="grid grid-cols-1 gap-1 rounded-xl bg-brand-tint p-2 sm:grid-cols-2">
        {category.brands.length === 0 && <p className="px-3 py-2 text-sm text-muted-foreground">Nog geen merken</p>}
        {category.brands.map((brand) => (
          <Link
            key={brand.id}
            href={brandHref(brand, category.type)}
            onClick={onNavigate}
            className="flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-card hover:text-primary"
          >
            <BrandLogo brand={brand} className="h-5 w-12 text-foreground" />
            {brand.name}
          </Link>
        ))}
      </div>
    </details>
  ))
}
