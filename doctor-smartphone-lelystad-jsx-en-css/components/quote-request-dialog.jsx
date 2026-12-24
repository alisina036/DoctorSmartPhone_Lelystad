"use client"

import { useRef, useState } from "react"
import { CheckCircle2, FileText } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { siteConfig } from "@/config/siteConfig"
import SendButton from "@/components/site/send-button"
import SentToast from "@/components/site/sent-toast"

const input =
  "w-full rounded-md border border-gray-400 bg-white px-3 py-2.5 text-base text-gray-900 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"

/**
 * Knop "Offerte" met een klein aanvraagformulier (handig voor verzekering of zakelijk).
 * Er gaat pas iets naar de server als de klant op Versturen drukt (één POST naar /api/quote-requests).
 */
export default function QuoteRequestDialog({ device = "", repair = "", compact = false }) {
  const [open, setOpen] = useState(false)
  const [state, setState] = useState({ kind: "idle", message: "" })
  const openedAt = useRef(0)
  const formRef = useRef(null)
  const [showToast, setShowToast] = useState(false)

  const onOpenChange = (value) => {
    setOpen(value)
    if (value) {
      openedAt.current = Date.now()
      if (state.kind === "done") setState({ kind: "idle", message: "" })
    }
  }

  // Gooit een fout als het niet gelukt is, zodat de verstuurknop dat kan tonen.
  const send = async () => {
    const form = new FormData(formRef.current)
    setState({ kind: "sending", message: "" })
    const fail = (message) => {
      setState({ kind: "error", message })
      throw new Error(message)
    }
    let res, data
    try {
      res = await fetch("/api/quote-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(form.entries()), openedAt: openedAt.current }),
      })
      data = await res.json().catch(() => ({}))
    } catch {
      fail("Geen verbinding. Probeer het opnieuw of bel ons.")
    }
    if (!res.ok) fail(data.error || "Versturen is mislukt. Probeer het opnieuw.")
  }

  const onSent = () => {
    setState({ kind: "done", message: "" })
    setShowToast(true)
  }

  const base = compact ? "min-h-11 px-3 py-2 text-sm" : "min-h-11 px-4 py-2.5 text-base"
  return (
    <>
    <SentToast open={showToast} onClose={() => setShowToast(false)} title="Offerte aangevraagd" description="We nemen contact met u op." />
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <button
          type="button"
          className={`inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white font-semibold text-gray-800 hover:border-primary hover:text-primary ${base}`}
        >
          <FileText aria-hidden="true" className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
          Offerte
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto duration-300 ease-out data-[state=open]:slide-in-from-bottom-4 motion-reduce:!animate-none sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Offerte aanvragen</DialogTitle>
          <DialogDescription>
            Voor een prijs op maat, een verzekering of zakelijk gebruik. We reageren meestal dezelfde dag.
          </DialogDescription>
        </DialogHeader>

        {state.kind === "done" ? (
          <div className="space-y-3 py-4 text-center" role="status">
            <CheckCircle2 className="mx-auto h-10 w-10 text-green-600" aria-hidden="true" />
            <p className="font-semibold">Bedankt, je aanvraag is verstuurd.</p>
            <p className="text-sm text-gray-600">{siteConfig.name} neemt contact met je op. Het gaat altijd vrijblijvend.</p>
          </div>
        ) : (
          <form ref={formRef} onSubmit={(e) => e.preventDefault()} className="space-y-3">
            {/* Verborgen veld voor bots: echte bezoekers zien en vullen dit niet in. */}
            <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
              <label>
                Website
                <input type="text" name="website" tabIndex={-1} autoComplete="off" />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="mb-1 block font-medium">Naam *</span>
                <input name="name" required minLength={2} maxLength={100} autoComplete="name" className={input} />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-medium">E-mail *</span>
                <input name="email" type="email" required maxLength={120} autoComplete="email" className={input} />
              </label>
            </div>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Telefoon</span>
              <input name="phone" type="tel" maxLength={40} autoComplete="tel" className={input} />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="mb-1 block font-medium">Toestel</span>
                <input name="device" defaultValue={device} maxLength={120} className={input} />
              </label>
              <label className="block text-sm">
                <span className="mb-1 block font-medium">Reparatie</span>
                <input name="repair" defaultValue={repair} maxLength={160} className={input} />
              </label>
            </div>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Bedrijf of verzekering (optioneel)</span>
              <input name="company" maxLength={120} placeholder="Naam en eventueel polis- of dossiernummer" className={input} />
            </label>
            <label className="block text-sm">
              <span className="mb-1 block font-medium">Toelichting</span>
              <textarea name="message" rows={3} maxLength={1500} className={input} />
            </label>

            <p role="alert" className="min-h-[1.25rem] text-sm font-medium text-red-700">{state.kind === "error" ? state.message : ""}</p>
            <SendButton label="Offerte aanvragen" onSend={send} onSuccess={onSent} />
            <p className="text-xs text-gray-500">We gebruiken je gegevens alleen om je aanvraag te beantwoorden.</p>
          </form>
        )}
      </DialogContent>
    </Dialog>
    </>
  )
}
