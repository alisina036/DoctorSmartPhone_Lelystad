'use client'

import { Fragment, useCallback, useEffect, useRef, useState } from 'react'
import { useReactToPrint } from 'react-to-print'
import { ChevronDown, ChevronRight, Eye, EyeOff, Loader2, Mail, PackageCheck, Printer, Search } from 'lucide-react'
import { countTickets, listTickets, resendTicketMail, revealTicketPin, setTicketStatus, updateTicket } from '@/app/admin/werkplaats/actions'
import { euro } from '@/lib/quote'
import { TICKET_LABEL, TICKET_STATUSES, TICKET_STYLE } from '@/lib/repair-ticket'
import RepairTicketSlip from '@/components/repair-ticket-slip'

const when = (d) => (d ? new Date(d).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }) : '—')
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim())
const field = 'rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary'

/** Alle reparatietickets: zoeken, filteren, status wijzigen, klant mailen en bon printen. */
export default function RepairOverview({ onCounts, refreshKey = 0 }) {
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('') // '' = alles wat nog bij ons ligt
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [openId, setOpenId] = useState('')
  const [busyId, setBusyId] = useState('')
  const [slip, setSlip] = useState(null)
  const slipRef = useRef(null)
  const print = useReactToPrint({ contentRef: slipRef, documentTitle: slip ? `Innamebewijs ${slip.number}` : 'Innamebewijs', onAfterPrint: () => setSlip(null) })

  const load = useCallback(async () => {
    try {
      const [list, counts] = await Promise.all([listTickets({ q, status }), countTickets()])
      setItems(list)
      onCounts?.(counts)
      setError('')
    } catch {
      setError('De tickets konden niet worden geladen.')
    }
  }, [q, status, onCounts])

  // Zoeken wacht even op het typen, zodat niet bij elke toets een aanvraag naar de server gaat.
  useEffect(() => {
    const t = setTimeout(load, q ? 350 : 0)
    return () => clearTimeout(t)
  }, [load, q, refreshKey])

  // Print de bon zodra hij in beeld staat.
  useEffect(() => {
    if (slip) setTimeout(print, 50)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slip])

  const replace = (ticket) => setItems((list) => list?.map((x) => (x._id === ticket._id ? { ...x, ...ticket } : x)))

  const changeStatus = async (t, value, extra = {}) => {
    if (value === t.status) return
    let options = { ...extra }
    if (value === 'klaar') {
      if (!isEmail(t.customer?.email)) return setError('Dit ticket heeft geen geldig e-mailadres, dus de klant kan niet worden gemaild.')
      if (!window.confirm(`Ticket ${t.number} op "Klaar om op te halen" zetten en ${t.customer.name || 'de klant'} mailen op ${t.customer.email}?`)) return
    }
    if (value === 'opgehaald' && t.hasPin && !window.confirm('De opgeslagen pincode wordt gewist. Doorgaan?')) return
    setBusyId(t._id)
    setNote('')
    const res = await setTicketStatus(t._id, value, options)
    setBusyId('')
    if (!res.ok) return setError(res.error)
    setError('')
    replace({ ...res.ticket, hasPin: value === 'opgehaald' ? false : t.hasPin })
    if (value === 'klaar') {
      if (res.mail?.ok) setNote(`Ticket ${t.number} staat op klaar en ${t.customer.email} is gemaild.`)
      else setError(`Ticket ${t.number} staat op klaar, maar de mail is niet verstuurd. ${res.mail?.error || ''}`)
    }
    load()
  }

  const resend = async (t, kind) => {
    if (!window.confirm(`${kind === 'ready' ? 'Ophaalmail' : 'Bevestigingsmail'} opnieuw sturen naar ${t.customer.email}?`)) return
    setBusyId(t._id)
    setNote('')
    const res = await resendTicketMail(t._id, kind)
    setBusyId('')
    if (!res.ok) return setError(res.error)
    setError('')
    replace(res.ticket)
    setNote(`Mail verstuurd naar ${t.customer.email}.`)
  }

  return (
    <section className="mt-6 rounded-xl border bg-white p-5">
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-[14rem] flex-1">
          <span className="mb-1 block text-xs font-semibold text-gray-600">Zoeken</span>
          <span className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Naam, telefoon, toestel of reparatienummer" className={`${field} w-full pl-9`} />
          </span>
        </label>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter op status">
        {[['', 'Nog bij ons'], ...TICKET_STATUSES.map((s) => [s, TICKET_LABEL[s]]), ['alles', 'Alles']].map(([value, label]) => (
          <button key={value || 'open'} type="button" aria-pressed={status === value} onClick={() => setStatus(value)} className={`rounded-full border px-3 py-1 text-xs font-semibold ${status === value ? 'border-primary bg-primary text-primary-foreground' : 'border-gray-300 bg-white text-gray-700 hover:border-primary'}`}>
            {label}
          </button>
        ))}
      </div>

      <p role="status" aria-live="polite" className="mt-3 min-h-[1.25rem] text-sm">
        {error && <span className="font-medium text-red-700">{error}</span>}
        {!error && note && <span className="font-medium text-green-700">{note}</span>}
      </p>

      {items === null ? (
        <p className="py-8 text-center text-sm text-gray-600"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Laden…</p>
      ) : items.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-600">{q || status ? 'Geen tickets gevonden voor deze selectie.' : 'Er ligt nu geen toestel in de werkplaats.'}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="w-8 py-2" />
                <th className="py-2 pr-3 font-semibold">Nummer</th>
                <th className="py-2 pr-3 font-semibold">Klant</th>
                <th className="py-2 pr-3 font-semibold">Toestel</th>
                <th className="py-2 pr-3 font-semibold">Ingenomen</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 text-right font-semibold"><span className="sr-only">Acties</span></th>
              </tr>
            </thead>
            <tbody>
              {items.map((t) => (
                <Fragment key={t._id}>
                  <tr className="border-b align-middle">
                    <td className="py-2.5">
                      <button type="button" onClick={() => setOpenId(openId === t._id ? '' : t._id)} aria-expanded={openId === t._id} aria-label={`Details van ${t.number}`} className="rounded p-1 text-gray-500 hover:bg-gray-100">
                        {openId === t._id ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      </button>
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-primary">{t.number}</td>
                    <td className="py-2.5 pr-3">
                      <span className="block">{t.customer?.name || '—'}</span>
                      {t.customer?.phone && <span className="block text-xs text-gray-500">{t.customer.phone}</span>}
                    </td>
                    <td className="py-2.5 pr-3">{t.device?.name || '—'}</td>
                    <td className="py-2.5 pr-3 text-gray-600">{when(t.createdAt)}</td>
                    <td className="py-2.5 pr-3">
                      <label className="sr-only" htmlFor={`st-${t._id}`}>Status {t.number}</label>
                      <select id={`st-${t._id}`} value={t.status} disabled={busyId === t._id} onChange={(e) => changeStatus(t, e.target.value)} className={`rounded-full border-0 py-1 pl-3 pr-7 text-xs font-semibold ${TICKET_STYLE[t.status] || ''}`}>
                        {TICKET_STATUSES.map((s) => <option key={s} value={s}>{TICKET_LABEL[s]}</option>)}
                      </select>
                    </td>
                    <td className="py-2.5 text-right">
                      {t.status !== 'klaar' && t.status !== 'opgehaald' ? (
                        <button type="button" disabled={busyId === t._id} onClick={() => changeStatus(t, 'klaar')} className="inline-flex items-center gap-1 rounded-md border border-primary px-2.5 py-1 text-xs font-semibold text-primary hover:bg-brand-tint disabled:opacity-50">
                          {busyId === t._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PackageCheck className="h-3.5 w-3.5" />} Markeer als klaar & mail klant
                        </button>
                      ) : t.status === 'klaar' ? (
                        <button type="button" disabled={busyId === t._id} onClick={() => changeStatus(t, 'opgehaald')} className="rounded-md border border-gray-300 px-2.5 py-1 text-xs font-semibold hover:bg-gray-50 disabled:opacity-50">Markeer als opgehaald</button>
                      ) : null}
                    </td>
                  </tr>
                  {openId === t._id && (
                    <tr className="border-b bg-gray-50">
                      <td />
                      <td colSpan={6} className="py-3 pr-3">
                        <TicketDetails ticket={t} busy={busyId === t._id} onSaved={replace} onError={setError} onNote={setNote} onPrint={() => setSlip(t)} onResend={resend} onStatus={changeStatus} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
          {items.length >= 150 && <p className="mt-3 text-xs text-gray-500">Alleen de 150 nieuwste worden getoond; gebruik het zoekveld voor oudere tickets.</p>}
        </div>
      )}

      {/* Onzichtbaar, alleen voor het afdrukken van de bon. */}
      <div aria-hidden="true" style={{ position: 'fixed', left: '-10000px', top: 0, width: '800px' }}>
        <div ref={slipRef}>{slip && <RepairTicketSlip ticket={slip} />}</div>
      </div>
    </section>
  )
}

function TicketDetails({ ticket: t, busy, onSaved, onError, onNote, onPrint, onResend, onStatus }) {
  const [pin, setPin] = useState(null)
  const [amount, setAmount] = useState(t.amount === null || t.amount === undefined ? '' : String(t.amount).replace('.', ','))
  const [saving, setSaving] = useState(false)
  const canMail = isEmail(t.customer?.email)

  const togglePin = async () => {
    if (pin !== null) return setPin(null)
    const res = await revealTicketPin(t._id)
    if (!res.ok) return onError(res.error)
    setPin(res.pin)
  }
  const saveAmount = async () => {
    setSaving(true)
    const res = await updateTicket(t._id, { amount })
    setSaving(false)
    if (!res.ok) return onError(res.error)
    onError('')
    onSaved(res.ticket)
    onNote(`Prijs van ${t.number} bijgewerkt.`)
  }
  const unchanged = (t.amount === null || t.amount === undefined ? '' : String(t.amount).replace('.', ',')) === amount.trim()

  return (
    <div className="grid gap-4 text-sm md:grid-cols-2">
      <div className="space-y-1.5">
        <p><span className="text-gray-500">E-mail:</span> {t.customer?.email || '—'}</p>
        {t.imei && <p><span className="text-gray-500">IMEI / serienummer:</span> {t.imei}</p>}
        {t.repairs?.length > 0 && (
          <ul className="list-inside list-disc">
            {t.repairs.map((r, i) => <li key={i}>{r.name}{r.quality ? ` (${r.quality})` : ''}{r.price !== null && r.price !== undefined ? ` – ${euro(r.price)}` : ''}</li>)}
          </ul>
        )}
        {t.description && <p className="whitespace-pre-line"><span className="text-gray-500">Klacht:</span> {t.description}</p>}
        {t.notes && <p className="whitespace-pre-line"><span className="text-gray-500">Staat bij inname:</span> {t.notes}</p>}
        <p className="text-xs text-gray-500">
          Bevestiging: {t.intakeMailAt ? `gemaild ${when(t.intakeMailAt)}` : 'niet verstuurd'} · Ophaalmail: {t.readyMailAt ? `gemaild ${when(t.readyMailAt)}` : 'niet verstuurd'}
        </p>
      </div>
      <div className="space-y-3">
        <div className="flex flex-wrap items-end gap-2">
          <label className="block"><span className="mb-1 block text-xs text-gray-600">Prijs (incl. BTW, leeg = nader te bepalen)</span>
            <span className="relative block">
              <span aria-hidden="true" className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500">€</span>
              <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-32 rounded-md border border-gray-300 py-1.5 pl-6 pr-2" />
            </span></label>
          <button type="button" disabled={saving || unchanged} onClick={saveAmount} className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-semibold hover:bg-white disabled:opacity-50">{saving ? 'Opslaan…' : 'Prijs opslaan'}</button>
        </div>
        {t.hasPin && (
          <p className="flex items-center gap-2">
            <button type="button" onClick={togglePin} className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-2.5 py-1 text-xs font-semibold hover:bg-white">
              {pin !== null ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />} {pin !== null ? 'Verberg pincode' : 'Toon pincode'}
            </button>
            {pin !== null && <code className="rounded bg-white px-2 py-1 font-mono text-sm">{pin}</code>}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onPrint} className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-2.5 py-1 text-xs font-semibold hover:bg-white"><Printer className="h-3.5 w-3.5" /> Bon printen</button>
          <button type="button" disabled={busy || !canMail} onClick={() => onResend(t, 'intake')} className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-2.5 py-1 text-xs font-semibold hover:bg-white disabled:opacity-50"><Mail className="h-3.5 w-3.5" /> Bevestiging opnieuw mailen</button>
          {t.status === 'klaar' && <button type="button" disabled={busy || !canMail} onClick={() => onResend(t, 'ready')} className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 px-2.5 py-1 text-xs font-semibold hover:bg-white disabled:opacity-50"><Mail className="h-3.5 w-3.5" /> Ophaalmail opnieuw</button>}
        </div>
      </div>
    </div>
  )
}
