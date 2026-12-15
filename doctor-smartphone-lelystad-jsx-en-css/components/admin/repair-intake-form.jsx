'use client'

import { useMemo, useRef, useState } from 'react'
import { useReactToPrint } from 'react-to-print'
import { AlertTriangle, CheckCircle2, Loader2, Plus, Printer, Trash2 } from 'lucide-react'
import { createTicket } from '@/app/admin/werkplaats/actions'
import { computeTotals, euro, MULTI_REPAIR_DISCOUNT } from '@/lib/quote'
import RepairPicker, { parseMoney } from '@/components/admin/repair-picker'
import RepairTicketSlip from '@/components/repair-ticket-slip'

const field = 'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary'
const blank = () => ({ customer: { name: '', email: '', phone: '' }, device: { id: '', name: '' }, imei: '', pin: '', lines: [], description: '', notes: '', amount: '', amountTouched: false, tbd: false })

/** Toestel innemen: klant, toestel, klacht en prijs vastleggen, bevestigingsmail versturen en een bon printen. */
export default function RepairIntakeForm({ onCreated }) {
  const [form, setForm] = useState(blank)
  const [status, setStatus] = useState({ kind: 'idle', message: '' })
  const [done, setDone] = useState(null) // { ticket, mail }
  const [custom, setCustom] = useState({ name: '', price: '' })
  const slipRef = useRef(null)
  const print = useReactToPrint({ contentRef: slipRef, documentTitle: done ? `Innamebewijs ${done.ticket.number}` : 'Innamebewijs' })
  const busy = status.kind === 'saving'

  // Voorgestelde prijs: som van de gekozen reparaties, met dezelfde meerdere-reparatiekorting als op de site.
  const suggested = useMemo(() => {
    const prices = form.lines.map((l) => ({ price: parseMoney(l.price) ?? 0 }))
    return computeTotals(prices, prices.length >= 2 ? MULTI_REPAIR_DISCOUNT : 0).total
  }, [form.lines])

  const change = (patch) => {
    setForm((f) => ({ ...f, ...patch }))
    setStatus((s) => (s.kind === 'error' ? { kind: 'idle', message: '' } : s))
  }
  const setLines = (lines) =>
    setForm((f) => {
      const prices = lines.map((l) => ({ price: parseMoney(l.price) ?? 0 }))
      const total = computeTotals(prices, prices.length >= 2 ? MULTI_REPAIR_DISCOUNT : 0).total
      return { ...f, lines, amount: f.amountTouched || lines.length === 0 ? f.amount : String(total).replace('.', ',') }
    })
  const amountValue = form.tbd ? null : form.amount.trim() === '' ? null : parseMoney(form.amount)
  const amountInvalid = !form.tbd && form.amount.trim() !== '' && parseMoney(form.amount) === null

  const submit = async (e) => {
    e.preventDefault()
    if (amountInvalid) return setStatus({ kind: 'error', message: 'De prijs moet een bedrag van 0 tot 10.000 zijn.' })
    if (form.lines.some((l) => parseMoney(l.price) === null)) return setStatus({ kind: 'error', message: 'Controleer de prijzen van de reparaties.' })
    setStatus({ kind: 'saving', message: 'Opslaan en mail versturen…' })
    const res = await createTicket({
      customer: form.customer,
      device: form.device,
      imei: form.imei,
      pin: form.pin,
      repairs: form.lines.map((l) => ({ ...l, price: parseMoney(l.price) })),
      description: form.description,
      notes: form.notes,
      amount: amountValue,
    })
    if (!res.ok) return setStatus({ kind: 'error', message: res.error })
    setStatus({ kind: 'idle', message: '' })
    setDone({ ticket: res.ticket, mail: res.mail })
    onCreated?.()
  }

  if (done) {
    const { ticket, mail } = done
    return (
      <section className="mt-6 rounded-xl border bg-white p-6">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-green-600" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-bold">Toestel ingenomen: {ticket.number}</h2>
            <p className="text-sm text-gray-700">{ticket.device?.name} van {ticket.customer?.name}</p>
            <p role="status" className={`mt-2 text-sm font-medium ${mail.ok ? 'text-green-700' : 'text-amber-800'}`}>
              {mail.ok ? `Bevestiging gemaild naar ${ticket.customer.email}.` : `Het ticket is opgeslagen, maar de bevestigingsmail is niet verstuurd. ${mail.error} Je kunt hem later opnieuw versturen vanuit het overzicht.`}
            </p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={print} className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-dark"><Printer className="h-4 w-4" /> Bon printen</button>
          <button type="button" onClick={() => { setForm(blank()); setDone(null) }} className="rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-gray-50">Nog een toestel innemen</button>
        </div>
        <div className="mt-6 max-h-[70vh] overflow-auto rounded-xl border bg-gray-100 p-2">
          <div ref={slipRef}><RepairTicketSlip ticket={ticket} /></div>
        </div>
      </section>
    )
  }

  return (
    <form onSubmit={submit} className="mt-6 space-y-6">
      <section className="rounded-xl border bg-white p-5">
        <h2 className="mb-3 text-lg font-bold">1. Klant</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block text-sm"><span className="mb-1 block text-xs text-gray-600">Naam *</span>
            <input required maxLength={100} autoComplete="off" className={field} value={form.customer.name} onChange={(e) => change({ customer: { ...form.customer, name: e.target.value } })} /></label>
          <label className="block text-sm"><span className="mb-1 block text-xs text-gray-600">E-mail * (voor de bevestiging en de ophaalmail)</span>
            <input required type="email" maxLength={120} autoComplete="off" className={field} value={form.customer.email} onChange={(e) => change({ customer: { ...form.customer, email: e.target.value } })} /></label>
          <label className="block text-sm"><span className="mb-1 block text-xs text-gray-600">Telefoon</span>
            <input type="tel" maxLength={40} autoComplete="off" className={field} value={form.customer.phone} onChange={(e) => change({ customer: { ...form.customer, phone: e.target.value } })} /></label>
        </div>
      </section>

      <section className="rounded-xl border bg-white p-5">
        <h2 className="mb-3 text-lg font-bold">2. Toestel en klacht</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="block text-sm sm:col-span-1"><span className="mb-1 block text-xs text-gray-600">Merk / model *</span>
            <input required maxLength={120} className={field} value={form.device.name} onChange={(e) => change({ device: { id: '', name: e.target.value } })} placeholder="Bijv. iPhone 15 Pro" /></label>
          <label className="block text-sm"><span className="mb-1 block text-xs text-gray-600">IMEI / serienummer (optioneel)</span>
            <input maxLength={40} inputMode="numeric" autoComplete="off" className={field} value={form.imei} onChange={(e) => change({ imei: e.target.value })} /></label>
          <label className="block text-sm"><span className="mb-1 block text-xs text-gray-600">Pincode / toegangscode (optioneel)</span>
            <input maxLength={40} autoComplete="off" className={field} value={form.pin} onChange={(e) => change({ pin: e.target.value })} />
            <span className="mt-1 block text-xs text-gray-500">Alleen zichtbaar in dit paneel, nooit in mails of op de bon. Wordt gewist zodra het toestel is opgehaald.</span></label>
        </div>

        <div className="mt-4">
          <RepairPicker
            lines={form.lines}
            onDevice={(d) => change({ device: d })}
            onAdd={(line) => setLines([...form.lines, line])}
            onError={(message) => setStatus({ kind: 'error', message })}
          />
        </div>

        {form.lines.length > 0 && (
          <ul className="mt-4 divide-y rounded-lg border">
            {form.lines.map((l, i) => (
              <li key={i} className="flex flex-wrap items-center gap-3 px-3 py-2">
                <span className="min-w-[10rem] flex-1 text-sm font-medium">{l.name}{l.quality && <span className="font-normal text-gray-600"> ({l.quality})</span>}</span>
                <span className="relative">
                  <span aria-hidden="true" className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-gray-500">€</span>
                  <input inputMode="decimal" aria-label={`Prijs ${l.name}`} aria-invalid={parseMoney(l.price) === null} value={l.price} onChange={(e) => setLines(form.lines.map((x, k) => (k === i ? { ...x, price: e.target.value } : x)))} className={`w-28 rounded-md border py-1.5 pl-6 pr-2 text-sm ${parseMoney(l.price) === null ? 'border-red-500' : 'border-gray-300'}`} />
                </span>
                <button type="button" onClick={() => setLines(form.lines.filter((_, k) => k !== i))} className="rounded p-1 text-red-500 hover:bg-red-50" aria-label={`${l.name} verwijderen`}><Trash2 className="h-4 w-4" /></button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex flex-wrap items-end gap-2 border-t pt-4">
          <label className="min-w-[12rem] flex-1 text-sm"><span className="mb-1 block text-xs text-gray-600">Eigen reparatieregel (optioneel)</span>
            <input className={field} value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} /></label>
          <label className="w-28 text-sm"><span className="mb-1 block text-xs text-gray-600">Prijs (€)</span>
            <input inputMode="decimal" className={field} value={custom.price} onChange={(e) => setCustom({ ...custom, price: e.target.value })} /></label>
          <button
            type="button"
            onClick={() => {
              const price = parseMoney(custom.price)
              if (!custom.name.trim() || price === null) return setStatus({ kind: 'error', message: 'Geef de eigen regel een omschrijving en een prijs.' })
              setLines([...form.lines, { name: custom.name.trim(), quality: '', price: String(price).replace('.', ','), custom: true }])
              setCustom({ name: '', price: '' })
            }}
            className="inline-flex items-center gap-1 rounded-md border border-primary px-3 py-2 text-sm font-semibold text-primary hover:bg-brand-tint"
          ><Plus className="h-4 w-4" /> Toevoegen</button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm"><span className="mb-1 block text-xs text-gray-600">Klacht / omschrijving</span>
            <textarea rows={3} maxLength={1500} className={field} value={form.description} onChange={(e) => change({ description: e.target.value })} placeholder="Wat is er aan de hand?" /></label>
          <label className="block text-sm"><span className="mb-1 block text-xs text-gray-600">Staat en schade bij inname</span>
            <textarea rows={3} maxLength={1500} className={field} value={form.notes} onChange={(e) => change({ notes: e.target.value })} placeholder="Bijv. kras op de achterkant, hoesje meegegeven" /></label>
        </div>
      </section>

      <section className="rounded-xl border bg-white p-5">
        <h2 className="mb-3 text-lg font-bold">3. Prijs</h2>
        <div className="flex flex-wrap items-end gap-4">
          <label className="block text-sm"><span className="mb-1 block text-xs text-gray-600">Afgesproken prijs (incl. BTW)</span>
            <span className="relative block">
              <span aria-hidden="true" className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-gray-500">€</span>
              <input inputMode="decimal" disabled={form.tbd} aria-invalid={amountInvalid} value={form.tbd ? '' : form.amount} onChange={(e) => change({ amount: e.target.value, amountTouched: true })} className={`w-36 rounded-md border py-2 pl-6 pr-2 text-sm disabled:bg-gray-100 ${amountInvalid ? 'border-red-500' : 'border-gray-300'}`} />
            </span></label>
          <label className="flex cursor-pointer items-center gap-2 pb-2 text-sm">
            <input type="checkbox" checked={form.tbd} onChange={(e) => change({ tbd: e.target.checked })} className="h-4 w-4 accent-[var(--primary)]" />
            Nader te bepalen
          </label>
          {form.lines.length > 0 && !form.tbd && form.amountTouched && parseMoney(form.amount) !== suggested && (
            <button type="button" onClick={() => change({ amount: String(suggested).replace('.', ','), amountTouched: false })} className="pb-2 text-xs text-primary underline">Terug naar {euro(suggested)}</button>
          )}
        </div>
        {form.lines.length >= 2 && <p className="mt-2 text-xs text-gray-500">Inclusief €{MULTI_REPAIR_DISCOUNT} korting voor meerdere reparaties; pas het bedrag aan als jullie iets anders afspreken.</p>}
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-dark disabled:opacity-60">
          {busy && <Loader2 className="h-4 w-4 animate-spin" />} Toestel innemen en klant mailen
        </button>
        <p role="status" aria-live="polite" className="text-sm">
          {status.kind === 'error' && <span className="flex items-center gap-1.5 font-medium text-red-700"><AlertTriangle className="h-4 w-4" />{status.message}</span>}
          {busy && <span className="text-gray-600">{status.message}</span>}
        </p>
      </div>
    </form>
  )
}
