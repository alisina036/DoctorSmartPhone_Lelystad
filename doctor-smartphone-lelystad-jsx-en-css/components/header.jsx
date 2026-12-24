"use client"

import { DesktopRepairMenu, MobileRepairMenu, useRepairMenu } from "@/components/repair-menu"
import { siteConfig } from "@/config/siteConfig"
import Link from "next/link"
import ThemeToggle from "@/components/theme-toggle"
import Image from "next/image"
import { useState, useEffect } from "react"
import dynamic from "next/dynamic"
import { Menu, X, Star, LayoutDashboard } from "lucide-react"

// Alleen voor ingelogde beheerders geladen: bezoekers downloaden deze code niet.
const AdminBar = dynamic(() => import("@/components/admin-bar"), { ssr: false })

const hasAdminHint = () => document.cookie.split("; ").some((c) => c === "admin_hint=1")

const LINKS_BEFORE = [["/", "Home"], ["/over-ons", "Over ons"]]
const LINKS_AFTER = [["/vitrine", "Vitrine"], ["/contact", "Contact"]]

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [animateButton, setAnimateButton] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)

  const repairMenu = useRepairMenu()

  useEffect(() => {
    setAnimateButton(true)
    setIsAdmin(hasAdminHint())
  }, [])

  const close = () => setMobileMenuOpen(false)
  const navLinks = (items, className) =>
    items.map(([href, label]) => (
      <Link key={href} href={href} className={className} onClick={close}>
        {label}
      </Link>
    ))

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 2xl:max-w-[1440px]">
        <div className="flex h-20 items-center justify-between gap-3">
          {/* Het logo heeft donkere letters: in dark mode krijgt het een wit vlak. */}
          <Link href="/" aria-label={siteConfig.name} className="flex min-w-0 items-center rounded-md dark:bg-[#fff] dark:px-2 dark:py-1" onClick={close}>
            <Image
              src={siteConfig.logo.src}
              alt={siteConfig.name}
              width={siteConfig.logo.width}
              height={siteConfig.logo.height}
              priority
              className="h-auto w-[190px] max-w-full select-none sm:w-[230px]"
            />
          </Link>

          <nav aria-label="Hoofdmenu" className="hidden items-center gap-6 whitespace-nowrap xl:flex">
            {navLinks(LINKS_BEFORE, "header-link")}
            <DesktopRepairMenu menu={repairMenu} />
            {navLinks(LINKS_AFTER, "header-link")}
          </nav>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {siteConfig.googleRating && (
              <div
                className="hidden items-center gap-2 whitespace-nowrap rounded-lg border border-border px-3 py-2 text-sm 2xl:flex"
                title={`${siteConfig.googleRating} sterren op Google`}
              >
                <Star className="h-4 w-4 fill-amber-500 text-amber-500" aria-hidden="true" />
                <span className="font-semibold">{siteConfig.googleRating}</span>
                <span className="sr-only">sterren op</span>
                <Image src="/logos/google.svg" alt="Google" width={18} height={18} />
              </div>
            )}
            {isAdmin && <AdminBar onUnauthorized={() => setIsAdmin(false)} />}
            <ThemeToggle />
            <Link href="/contact" className={`header-cta-button ${animateButton ? "animate-pulse-once" : ""}`}>
              Afspraak Maken
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label={mobileMenuOpen ? "Menu sluiten" : "Menu openen"}
              aria-expanded={mobileMenuOpen}
              className="flex h-11 w-11 items-center justify-center text-foreground xl:hidden"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="max-h-[calc(100dvh-5rem)] overflow-y-auto border-t border-border py-4 xl:hidden">
            <nav aria-label="Mobiel menu" className="flex flex-col gap-2">
              {navLinks(LINKS_BEFORE, "mobile-header-link")}
              <MobileRepairMenu menu={repairMenu} onNavigate={close} />
              {navLinks(LINKS_AFTER, "mobile-header-link")}
              {isAdmin && (
                <Link href="/admin" className="mobile-header-link inline-flex items-center gap-2" onClick={close}>
                  <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
                  Admin dashboard
                </Link>
              )}
              <Link href="/contact" className="mobile-header-cta-button md:hidden" onClick={close}>
                Afspraak Maken
              </Link>
            </nav>
          </div>
        )}
      </div>
    </header>
  )
}
