'use client'

import { useCallback, useEffect, useState } from 'react'
import { Loader2, Mail, Phone } from 'lucide-react'
import { listQuoteRequests, setQuoteRequestStatus } from '@/app/admin/offerte/actions'
import { REQUEST_LABEL, REQUEST_STATUSES, REQUEST_STYLE } from '@/lib/quote'

const when = (d) => new Date(d).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** Offerte-aanvragen die klanten via de website hebben gedaan. */
export default function QuoteRequests({ onMakeQuote, onCount }) {
  const [items, setItems] = useState(null)
  const [includeDone, setIncludeDone] = useState(false)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  const load = useCallback(async () => {
    try {
      const list = await listQuoteRequests({ includeDone })
      setItems(list)
      onCount?.(list.filter((x) => x.status === 'nieuw').length)
      setError('')
    } catch {
      setError('De aanvragen konden niet worden geladen.')
    }
  }, [includeDone, onCount])
  useEffect(() => { load() }, [load])

  const change = async (id, status) => {
    setBusyId(id)
    const res = await setQuoteRequestStatus(id, status)
    setBusyId('')
    if (!res.ok) return setError(res.error)
    load()
  }

  const make = async (req) => {
    if (req.status === 'nieuw') await setQuoteRequestStatus(req._id, 'opgepakt')
    onMakeQuote(req)
  }

  return (
    <section className="mt-6 rounded-xl border bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">Aanvragen van klanten via het formulier "Offerte aanvragen" op de website.</p>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={includeDone} onChange={(e) => setIncludeDone(e.target.checked)} className="h-4 w-4 accent-[var(--primary)]" />
          Afgehandelde tonen
        </label>
      </div>
      <p role="status" aria-live="polite" className="mt-2 min-h-[1.25rem] text-sm font-medium text-red-700">{error}</p>

      {items === null ? (
        <p className="py-8 text-center text-sm text-gray-600"><Loader2 className="mr-2 inline h-4 w-4 animate-spin" />Laden…</p>
      ) : items.length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-600">Geen openstaande aanvragen.</p>
      ) : (
        <ul className="divide-y">
          {items.map((x) => (
            <li key={x._id} className="grid gap-3 py-4 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="min-w-0 space-y-1 text-sm">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{x.name}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${REQUEST_STYLE[x.status]}`}>{REQUEST_LABEL[x.status]}</span>
                  <span className="text-xs text-gray-500">{when(x.createdAt)}</span>
                </p>
                <p className="text-gray-700">
                  {[x.device, x.repair].filter(Boolean).join(' · ') || 'Geen toestel opgegeven'}
                  {x.company && <span className="ml-2 rounded bg-gray-100 px-1.5 py-0.5 text-xs">{x.company}</span>}
                </p>
                {x.message && <p className="whitespace-pre-line text-gray-600">{x.message}</p>}
                <p className="flex flex-wrap gap-4 pt-1 text-xs text-gray-600">
                  <a href={`mailto:${x.email}`} className="inline-flex items-center gap-1 hover:text-primary"><Mail className="h-3.5 w-3.5" />{x.email}</a>
                  {x.phone && <a href={`tel:${x.phone}`} className="inline-flex items-center gap-1 hover:text-primary"><Phone className="h-3.5 w-3.5" />{x.phone}</a>}
                </p>
              </div>
              <div className="flex flex-wrap items-start gap-2 md:justify-end">
                <button type="button" onClick={() => make(x)} className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary-dark">Maak offerte</button>
                <label className="sr-only" htmlFor={`req-${x._id}`}>Status van aanvraag van {x.name}</label>
                <select id={`req-${x._id}`} value={x.status} disabled={busyId === x._id} onChange={(e) => change(x._id, e.target.value)} className="rounded-md border border-gray-300 py-1.5 pl-2 pr-6 text-xs">
                  {REQUEST_STATUSES.map((s) => <option key={s} value={s}>{REQUEST_LABEL[s]}</option>)}
                </select>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
