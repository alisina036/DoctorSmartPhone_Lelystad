"use client"

import { usePathname } from "next/navigation"
import AdminTopbar from "@/components/admin-topbar"
import SmoothScroll from "@/components/motion/smooth-scroll"
import PageMain from "@/components/motion/page-transition"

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
      <SmoothScroll />
      {header}
      <PageMain path={path} className="min-h-screen">
        {children}
      </PageMain>
      {footer}
      {floating}
    </>
  )
}
