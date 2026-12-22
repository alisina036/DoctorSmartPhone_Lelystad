"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Lock } from "lucide-react"

/** Tweede inlogstap voor de super-admin. Het wachtwoord gaat alleen naar de server en wordt daar gecontroleerd. */
export default function SuperGate() {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError("")
    const form = new FormData(e.currentTarget)
    try {
      const res = await fetch("/api/admin/super/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return setError(data.error || "Inloggen is mislukt.")
      router.refresh()
    } catch {
      setError("Geen verbinding. Probeer het opnieuw.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-sm rounded-xl border border-border bg-card p-6 shadow-sm">
      <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Lock className="h-5 w-5" aria-hidden="true" />
      </span>
      <h1 className="text-xl font-bold">Modules beheren</h1>
      <p className="mb-5 mt-1 text-sm text-muted-foreground">Alleen voor de super-admin. Log opnieuw in met je beheergegevens.</p>
      <label className="mb-1 block text-sm font-medium" htmlFor="super-email">E-mailadres</label>
      <input id="super-email" name="email" type="email" required autoComplete="username" className="mb-3 w-full rounded-lg border border-border bg-background px-3 py-2.5" />
      <label className="mb-1 block text-sm font-medium" htmlFor="super-password">Wachtwoord</label>
      <input id="super-password" name="password" type="password" required autoComplete="current-password" className="mb-4 w-full rounded-lg border border-border bg-background px-3 py-2.5" />
      <p role="alert" className="min-h-[1.25rem] text-sm font-medium text-red-600">{error}</p>
      <button type="submit" disabled={busy} className="mt-1 w-full rounded-lg bg-primary py-2.5 font-semibold text-primary-foreground transition-colors hover:bg-primary-dark disabled:opacity-60">
        {busy ? "Controleren…" : "Inloggen"}
      </button>
    </form>
  )
}
