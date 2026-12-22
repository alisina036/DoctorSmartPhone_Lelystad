"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { useModules } from "@/components/use-modules"
import { NotificationSkeleton } from "@/components/skeletons"
import { Bell, CalendarDays, CheckCheck, FileText, LayoutDashboard, PackageX } from "lucide-react"

const READ_KEY = "admin-notifications-read"
const POLL_MS = 60_000
const TYPES = {
  afspraak: { label: "Afspraak", icon: CalendarDays },
  offerte: { label: "Offerte", icon: FileText },
  voorraad: { label: "Voorraad", icon: PackageX },
}

const readStored = () => {
  try {
    return new Set(JSON.parse(localStorage.getItem(READ_KEY) || "[]"))
  } catch {
    return new Set()
  }
}

const when = (value) => {
  const d = new Date(value)
  const time = d.toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit" })
  const days = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000)
  if (days <= 0) return `Vandaag ${time}`
  if (days === 1) return `Gisteren ${time}`
  return d.toLocaleDateString("nl-NL", { day: "numeric", month: "short" })
}

/**
 * Admin-knop en meldingenbel voor in de navbar. Wordt alleen geladen voor ingelogde beheerders (zie Header),
 * dus bezoekers downloaden deze code niet en doen geen extra aanvragen. Meldingen komen uit /api/admin/notifications.
 * Welke meldingen gelezen zijn, onthoudt deze browser zelf (localStorage).
 */
export default function AdminBar({ onUnauthorized, showDashboardLink = true }) {
  const router = useRouter()
  const { ready, enabled } = useModules()
  const bellOn = enabled("notificaties")
  const reduce = useReducedMotion()
  const [items, setItems] = useState([])
  const [read, setRead] = useState(() => new Set())
  const [open, setOpen] = useState(false)
  const [error, setError] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [ringKey, setRingKey] = useState(0)
  const box = useRef(null)
  const lastUnread = useRef(0)

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/notifications", { cache: "no-store" })
      if (res.status === 401) return onUnauthorized?.()
      if (res.status === 403) return setItems([]) // module uitgeschakeld
      if (!res.ok) throw new Error("fout")
      const data = await res.json()
      setItems(data.items || [])
      setError(false)
    } catch {
      setError(true)
    } finally {
      setLoaded(true)
    }
  }, [onUnauthorized])

  useEffect(() => {
    setRead(readStored())
    if (!ready || !bellOn) return // uitgeschakeld: geen aanvragen en geen polling
    load()
    const timer = setInterval(() => document.visibilityState === "visible" && load(), POLL_MS)
    const refresh = () => document.visibilityState === "visible" && load()
    document.addEventListener("visibilitychange", refresh)
    window.addEventListener("focus", refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", refresh)
      window.removeEventListener("focus", refresh)
    }
  }, [load, ready, bellOn])

  // Gelezen-lijst opschonen tot wat nog bestaat, zodat hij niet blijft groeien.
  useEffect(() => {
    if (items.length === 0) return
    const ids = new Set(items.map((i) => i.id))
    setRead((prev) => {
      const next = new Set([...prev].filter((id) => ids.has(id)))
      if (next.size !== prev.size) localStorage.setItem(READ_KEY, JSON.stringify([...next]))
      return next.size === prev.size ? prev : next
    })
  }, [items])

  const unread = items.filter((i) => !read.has(i.id)).length

  // Belletje beweegt alleen als er méér ongelezen meldingen zijn dan eerst.
  useEffect(() => {
    if (unread > lastUnread.current && lastUnread.current !== undefined && !reduce) setRingKey((k) => k + 1)
    lastUnread.current = unread
  }, [unread, reduce])

  // Sluiten bij klik buiten het venster en met Escape.
  useEffect(() => {
    if (!open) return
    const onDown = (e) => box.current && !box.current.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === "Escape" && setOpen(false)
    document.addEventListener("mousedown", onDown)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", onDown)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  const persist = (set) => {
    setRead(set)
    try {
      localStorage.setItem(READ_KEY, JSON.stringify([...set]))
    } catch {}
  }
  const markRead = (id) => persist(new Set([...read, id]))
  const markAll = () => persist(new Set(items.map((i) => i.id)))
  const toggle = () => {
    if (!open) load()
    setOpen(!open)
  }
  const openItem = (item) => {
    markRead(item.id)
    setOpen(false)
    router.push(item.href)
  }

  return (
    <div className="flex items-center gap-2" ref={box}>
      <Link
        href="/admin"
        aria-label="Naar het admin dashboard"
        title="Admin dashboard"
        className={`${showDashboardLink ? "hidden sm:inline-flex" : "hidden"} h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary`}
      >
        <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
        Admin
      </Link>

      {bellOn && (
      <div className="relative">
        <button
          type="button"
          onClick={toggle}
          aria-label={unread > 0 ? `Meldingen, ${unread} ongelezen` : "Meldingen"}
          aria-expanded={open}
          aria-haspopup="dialog"
          className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-border text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
          <motion.span
            key={ringKey}
            className="inline-flex origin-top"
            animate={ringKey > 0 && !reduce ? { rotate: [0, -14, 11, -7, 4, 0] } : { rotate: 0 }}
            transition={{ duration: 0.9, ease: "easeInOut" }}
            whileHover={reduce ? undefined : { rotate: [0, -10, 8, 0], transition: { duration: 0.5 } }}
          >
            <Bell className="h-5 w-5" aria-hidden="true" />
          </motion.span>
          <AnimatePresence>
            {unread > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                transition={{ type: "spring", stiffness: 500, damping: 28 }}
                className="absolute -right-1 -top-1 flex h-[1.15rem] min-w-[1.15rem] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-none text-primary-foreground ring-2 ring-card"
              >
                {unread > 9 ? "9+" : unread}
              </motion.span>
            )}
          </AnimatePresence>
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              role="dialog"
              aria-label="Meldingen"
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -6 }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -6 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              style={{ transformOrigin: "top right" }}
              className="fixed inset-x-3 top-[4.75rem] z-[60] overflow-hidden rounded-xl border border-border bg-card text-foreground shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
            >
              <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
                <p className="font-semibold">Meldingen</p>
                <button
                  type="button"
                  onClick={markAll}
                  disabled={unread === 0}
                  className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-brand-tint disabled:text-muted-foreground disabled:hover:bg-transparent"
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Alles als gelezen
                </button>
              </div>

              <div className="max-h-[min(24rem,60vh)] overflow-y-auto overscroll-contain">
                {error && <p className="px-4 py-6 text-center text-sm text-red-600">Meldingen konden niet worden geladen.</p>}
                {!error && !loaded && <NotificationSkeleton />}
                {!error && loaded && items.length === 0 && <p className="px-4 py-8 text-center text-sm text-muted-foreground">Geen meldingen. Alles is bijgewerkt.</p>}
                <ul>
                  {items.map((item) => {
                    const { label, icon: Icon } = TYPES[item.type] || TYPES.afspraak
                    const isNew = !read.has(item.id)
                    return (
                      <li key={item.id} className="border-b border-border last:border-b-0">
                        <button
                          type="button"
                          onClick={() => openItem(item)}
                          className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-brand-tint focus-visible:bg-brand-tint focus-visible:outline-none ${isNew ? "bg-brand-tint/60" : ""}`}
                        >
                          <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${isNew ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-2">
                              <span className={`truncate text-sm ${isNew ? "font-semibold" : "font-medium text-muted-foreground"}`}>{item.title}</span>
                              <span className="shrink-0 text-[11px] text-muted-foreground">{when(item.at)}</span>
                            </span>
                            <span className="mt-0.5 block text-xs text-muted-foreground">
                              <span className="font-semibold uppercase tracking-wide text-primary">{label}</span> · {item.summary}
                            </span>
                          </span>
                          {isNew && <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Ongelezen" />}
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      )}
    </div>
  )
}
