"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import dynamic from "next/dynamic"
import { ExternalLink } from "lucide-react"
import { siteConfig } from "@/config/siteConfig"

const AdminBar = dynamic(() => import("@/components/admin-bar"), { ssr: false })

/**
 * Slanke bovenbalk voor het admin-paneel: het logo brengt je altijd terug naar de homepage.
 * De meldingenbel verschijnt alleen voor een ingelogde beheerder (hint-cookie), niet op het inlogscherm.
 */
export default function AdminTopbar() {
  const [isAdmin, setIsAdmin] = useState(false)
  useEffect(() => {
    setIsAdmin(document.cookie.split("; ").some((c) => c === "admin_hint=1"))
  }, [])

  return (
    <header className="bg-card sticky top-0 z-50 border-b border-border">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            aria-label={`${siteConfig.name}: naar de homepage`}
            title="Naar de homepage"
            className="flex shrink-0 items-center rounded-md dark:bg-[#fff] dark:px-2 dark:py-1"
          >
            <Image
              src={siteConfig.logo.src}
              alt={siteConfig.name}
              width={siteConfig.logo.width}
              height={siteConfig.logo.height}
              priority
              className="h-auto w-[150px] select-none sm:w-[180px]"
            />
          </Link>
          <span className="hidden rounded-full border border-border px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground sm:inline">Admin</span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/"
            className="hidden h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary sm:inline-flex"
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" />
            Naar website
          </Link>
          {isAdmin && <AdminBar showDashboardLink={false} onUnauthorized={() => setIsAdmin(false)} />}
        </div>
      </div>
    </header>
  )
}
