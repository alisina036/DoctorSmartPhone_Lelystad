"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { RefreshCw, LogOut } from "lucide-react"
import { Switch } from "@/components/ui/switch"
import { clearModulesCache } from "@/components/use-modules"

const when = (iso) => (iso ? new Date(iso).toLocaleString("nl-NL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "nog nooit")

export default function ModulesPanel({ modules, initialFlags, updatedAt: initialUpdatedAt }) {
  const router = useRouter()
  const [saved, setSaved] = useState(initialFlags)
  const [flags, setFlags] = useState(initialFlags)
  const [updatedAt, setUpdatedAt] = useState(initialUpdatedAt)
  const [busy, setBusy] = useState("")
  const [status, setStatus] = useState(null) // { ok, text }
  const label = (key) => modules.find((m) => m.key === key)?.label || key
  const dirty = modules.some((m) => flags[m.key] !== saved[m.key])
  const missing = (m) => (m.requires || []).filter((r) => !flags[r])

  function toggle(key, on) {
    setStatus(null)
    setFlags((prev) => {
      const next = { ...prev, [key]: on }
      // Voorraad uit: modules die erop leunen (kassa) gaan mee uit.
      if (!on) for (const m of modules) if ((m.requires || []).includes(key)) next[m.key] = false
      return next
    })
  }

  async function call(method, body, name) {
    setBusy(name)
    setStatus(null)
    try {
      const res = await fetch("/api/admin/super/modules", { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined })
      const data = await res.json().catch(() => ({}))
      if (res.status === 401 || res.status === 403) return router.refresh()
      if (!res.ok) return setStatus({ ok: false, text: data.error || "Er ging iets mis." })
      setSaved(data.flags)
      setFlags(data.flags)
      setUpdatedAt(data.updatedAt)
      clearModulesCache()
      return setStatus({ ok: true, text: name === "save" ? "Opgeslagen. De wijziging werkt direct door." : "Cache ververst." })
    } catch {
      setStatus({ ok: false, text: "Geen verbinding. Probeer het opnieuw." })
    } finally {
      setBusy("")
    }
  }

  async function logout() {
    await fetch("/api/admin/super/logout", { method: "POST" }).catch(() => {})
    clearModulesCache()
    router.refresh()
  }

  return (
    <section className="rounded-xl border border-border bg-card shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
        <div>
          <h1 className="text-xl font-bold">Modules beheren</h1>
          <p className="text-xs text-muted-foreground">Laatst gewijzigd: {when(updatedAt)}</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => call("POST", { action: "refresh" }, "refresh")} disabled={Boolean(busy)} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-medium transition-colors hover:border-primary hover:text-primary disabled:opacity-60">
            <RefreshCw className={`h-4 w-4 ${busy === "refresh" ? "animate-spin" : ""}`} aria-hidden="true" />
            Cache verversen
          </button>
          <button type="button" onClick={logout} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-medium transition-colors hover:border-primary hover:text-primary">
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Afmelden
          </button>
        </div>
      </header>

      <ul>
        {modules.map((m) => {
          const blocked = missing(m).length > 0
          const on = Boolean(flags[m.key])
          return (
            <li key={m.key} className="flex items-center justify-between gap-4 border-b border-border px-5 py-3.5 last:border-b-0">
              <div className="min-w-0">
                <label htmlFor={`mod-${m.key}`} className="block font-semibold">{m.label}</label>
                <p className="text-sm text-muted-foreground">{m.description}</p>
                {blocked && <p className="mt-0.5 text-xs font-medium text-amber-700">Eerst {missing(m).map(label).join(", ")} aanzetten.</p>}
                {!blocked && (m.requires || []).length > 0 && <p className="mt-0.5 text-xs text-muted-foreground">Vereist: {m.requires.map(label).join(", ")}</p>}
              </div>
              <Switch id={`mod-${m.key}`} checked={on} disabled={Boolean(busy) || (blocked && !on)} onCheckedChange={(v) => toggle(m.key, v)} aria-label={`${m.label} ${on ? "uitzetten" : "aanzetten"}`} />
            </li>
          )
        })}
      </ul>

      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4">
        <p role="status" className={`text-sm font-medium ${status ? (status.ok ? "text-emerald-700" : "text-red-600") : "text-muted-foreground"}`}>
          {status?.text || (dirty ? "Er zijn niet-opgeslagen wijzigingen." : "Alles is opgeslagen.")}
        </p>
        <div className="flex items-center gap-2">
          {dirty && (
            <button type="button" onClick={() => { setFlags(saved); setStatus(null) }} className="h-10 rounded-lg px-3 text-sm font-medium text-muted-foreground hover:text-foreground">
              Ongedaan maken
            </button>
          )}
          <button type="button" onClick={() => call("PUT", { flags }, "save")} disabled={!dirty || Boolean(busy)} className="h-10 rounded-lg bg-primary px-5 font-semibold text-primary-foreground transition-colors hover:bg-primary-dark disabled:opacity-50">
            {busy === "save" ? "Opslaan…" : "Opslaan"}
          </button>
        </div>
      </footer>
    </section>
  )
}
