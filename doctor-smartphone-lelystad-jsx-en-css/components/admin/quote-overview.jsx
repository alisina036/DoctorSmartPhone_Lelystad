'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2, Mail, Search } from 'lucide-react'
import { emailQuote, listQuotes, setQuoteStatus } from '@/app/admin/offerte/actions'
import { euro, QUOTE_STATUSES, STATUS_LABEL, STATUS_STYLE } from '@/lib/quote'

const nl = (d) => (d ? new Date(d).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || '').trim())
const field = 'rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary'

/** Alle offertes met zoeken, statusfilter, opnieuw bekijken en opnieuw versturen. */
export default function QuoteOverview({ onOpen }) {
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [items, setItems] = useState(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')
  const [note, setNote] = useState('')

  const load = useCallback(async () => {
    try {
      setItems(await listQuotes({ q, status }))
      setError('')
    } catch {
      setError('De offertes konden niet worden geladen.')
    }
  }, [q, status])

  // Zoeken wacht even op het typen, zodat niet bij elke toets een aanvraag naar de server gaat.
  useEffect(() => {
    const t = setTimeout(load, q ? 350 : 0)
    return () => clearTimeout(t)
  }, [load, q])

  const changeStatus = async (id, value) => {
    setBusyId(id)
    const res = await setQuoteStatus(id, value)
    setBusyId('')
    if (!res.ok) return setError(res.error)
    setItems((list) => list.map((x) => (x._id === id ? { ...x, status: value } : x)))
  }

  const resend = async (quote) => {
    const verb = quote.status === 'concept' ? 'versturen' : 'opnieuw versturen'
    if (!window.confirm(`Offerte ${quote.number} ${verb} naar ${quote.customer.email}?`)) return
    setBusyId(quote._id)
    setNote('')
    const res = await emailQuote(quote._id)
    setBusyId('')
    if (!res.ok) return setError(res.error)
    setError('')
    setNote(`Offerte ${quote.number} is gemaild naar ${quote.customer.email}.`)
    load()
  }

  return (
    <section className="mt-6 rounded-xl border bg-white p-5">
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-[14rem] flex-1">
          <span className="mb-1 block text-xs font-semibold text-gray-600">Zoeken</span>
          <span className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nummer, naam, e-mail of telefoon" className={`${field} w-full pl-9`} />
          </span>
        </label>
        <label>
          <span className="mb-1 block text-xs font-semibold text-gray-600">Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={field}>
            <option value="">Alle</option>
            {QUOTE_STATUSES.map((s) => (
              <option key={s} value={s}>{STATUS_LABEL[s]}</option>
            ))}
          </select>
        </label>
      </div>

      <p role="status" aria-live="polite" className="mt-3 min-h-[1.25rem] text-sm">
        {error && <span className="font-medium text-red-700">{error}</span>}
        {!error && note && <span className="font-medium text-green-700">{note}</span>}
      </p>

      {items === null ? (
        <p className="py-8 text-center text-sm text-gray-600"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Laden…</p>
      ) : items.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-600">{q || status ? 'Geen offertes gevonden voor deze selectie.' : 'Nog geen offertes.'}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase tracking-wide text-gray-500">
                <th className="py-2 pr-3 font-semibold">Offerte</th>
                <th className="py-2 pr-3 font-semibold">Klant</th>
                <th className="py-2 pr-3 font-semibold">Datum</th>
                <th className="py-2 pr-3 text-right font-semibold">Totaal</th>
                <th className="py-2 pr-3 font-semibold">Status</th>
                <th className="py-2 text-right font-semibold"><span className="sr-only">Acties</span></th>
              </tr>
            </thead>
            <tbody>
              {items.map((x) => (
                <tr key={x._id} className="border-b last:border-b-0 align-middle">
                  <td className="py-2.5 pr-3 font-medium text-primary">
                    <button type="button" onClick={() => onOpen(x._id)} className="hover:underline">{x.number}</button>
                  </td>
                  <td className="py-2.5 pr-3">
                    <span className="block">{x.customer?.name || '—'}</span>
                    {x.customer?.email && <span className="block text-xs text-gray-500">{x.customer.email}</span>}
                  </td>
                  <td className="py-2.5 pr-3 text-gray-600">
                    {nl(x.createdAt)}
                    {x.sentAt && <span className="block text-xs text-gray-500">verstuurd {nl(x.sentAt)}</span>}
                  </td>
                  <td className="py-2.5 pr-3 text-right font-semibold">{euro(x.total)}</td>
                  <td className="py-2.5 pr-3">
                    <label className="sr-only" htmlFor={`status-${x._id}`}>Status {x.number}</label>
                    <select
                      id={`status-${x._id}`}
                      value={x.status}
                      disabled={busyId === x._id}
                      onChange={(e) => changeStatus(x._id, e.target.value)}
                      className={`rounded-full border-0 py-1 pl-3 pr-7 text-xs font-semibold ${STATUS_STYLE[x.status] || ''}`}
                    >
                      {QUOTE_STATUSES.map((s) => (
                        <option key={s} value={s}>{STATUS_LABEL[s]}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2.5 text-right">
                    <span className="inline-flex flex-wrap justify-end gap-2">
                      <button type="button" onClick={() => onOpen(x._id)} className="rounded-md border border-gray-300 px-2.5 py-1 text-xs font-semibold hover:bg-gray-50">Bekijken</button>
                      <button
                        type="button"
                        disabled={busyId === x._id || !isEmail(x.customer?.email)}
                        title={isEmail(x.customer?.email) ? '' : 'Geen e-mailadres bij deze offerte'}
                        onClick={() => resend(x)}
                        className="inline-flex items-center gap-1 rounded-md border border-primary px-2.5 py-1 text-xs font-semibold text-primary hover:bg-brand-tint disabled:border-gray-200 disabled:text-gray-400"
                      >
                        {busyId === x._id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Mail className="h-3.5 w-3.5" />}
                        {x.status === 'concept' ? 'Versturen' : 'Opnieuw versturen'}
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {items.length >= 150 && <p className="mt-3 text-xs text-gray-500">Alleen de 150 nieuwste worden getoond; gebruik het zoekveld voor oudere offertes.</p>}
        </div>
      )}
    </section>
  )
}
