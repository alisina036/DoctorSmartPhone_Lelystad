"use client"

import { usePathname } from "next/navigation"
import AdminTopbar from "@/components/admin-topbar"

/**
 * Publieke omlijsting (menu, footer, zweefknoppen) voor de website. In het admin-paneel (/admin en /database) ontbreekt die:
 * daar staat een eigen navigatie, en de zweefknoppen zouden de kassa en formulieren afdekken.
 * De onderdelen komen als props van de (server) layout, dus er verandert niets aan wat een bezoeker te zien krijgt.
 */
export default function SiteChrome({ header, footer, floating, children }) {
  const path = usePathname() || ""
  const inAdmin = path.startsWith("/admin") || path === "/database"
  if (inAdmin) {
    return (
      <>
        <AdminTopbar />
        <main className="min-h-[calc(100vh-4rem)] bg-gray-50">{children}</main>
      </>
    )
  }
  return (
    <>
      {header}
      <main className="min-h-screen">{children}</main>
      {footer}
      {floating}
    </>
  )
}
