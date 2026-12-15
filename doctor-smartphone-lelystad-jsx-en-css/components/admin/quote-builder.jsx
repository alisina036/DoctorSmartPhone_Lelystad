'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useReactToPrint } from 'react-to-print'
import { AlertTriangle, Check, Loader2, Mail, Plus, Printer, Search, Trash2 } from 'lucide-react'
import { fetchBundle } from '@/lib/catalog-client'
import { createIndex, search, tokenize } from '@/lib/fuzzy'
import { getDeviceRepairsAdmin } from '@/app/admin/actions'
import { emailQuote, listQuotes, loadQuote, saveQuote, setQuoteStatus } from '@/app/admin/offerte/actions'
import { groupByCategory } from '@/lib/repair-categories'
import { isDiagnose, repairOptions, repairTitle } from '@/lib/repair-display'
import { computeTotals, euro, lineWarranty, MULTI_REPAIR_DISCOUNT, VALID_DAYS } from '@/lib/quote'
import QuoteDocument from '@/components/quote-document'

const blank = () => ({ id: null, number: null, createdAt: null, validUntil: null, validDays: VALID_DAYS, customer: { name: '', email: '', phone: '' }, note: '', lines: [], discount: 0, discountTouched: false })
const STATUSES = ['concept', 'verzonden', 'akkoord', 'afgewezen']
const field = 'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary'
const parseMoney = (t) => {
  const n = Number(String(t ?? '').trim().replace(',', '.'))
  return Number.isFinite(n) && n >= 0 && n <= 10000 ? Math.round(n * 100) / 100 : null
}

export default function QuoteBuilder() {
  const [quote, setQuote] = useState(blank)
  const [dirty, setDirty] = useState(false)
  const [status, setStatus] = useState({ kind: 'idle', message: '' })
  const [recent, setRecent] = useState([])
  const [catalog, setCatalog] = useState({ brands: [], devices: [], types: [] })
  const [query, setQuery] = useState('')
  const [device, setDevice] = useState(null)
  const [repairs, setRepairs] = useState({ state: 'idle', items: [], error: '' })
  const [showAll, setShowAll] = useState(false)
  const [custom, setCustom] = useState({ name: '', price: '' })
  const printRef = useRef(null)
  const busy = status.kind === 'saving' || status.kind === 'sending'

  const refreshRecent = useCallback(() => listQuotes().then(setRecent).catch(() => {}), [])
  useEffect(() => {
    refreshRecent()
    fetchBundle().then((b) => [b.brands, b.devices, b.repairTypes])
      .then(([brands, devices, types]) => setCatalog({ brands: brands || [], devices: devices || [], types: types || [] }))
      .catch(() => setStatus({ kind: 'error', message: 'De toestellenlijst kon niet worden geladen.' }))
  }, [refreshRecent])

  const index = useMemo(() => {
    const brandName = new Map(catalog.brands.map((b) => [b.id, b.name]))
    return createIndex(catalog.devices, (d) => d.name, (d) => d.brandId).map((e) => ({ ...e, words: [...new Set([...e.words, ...tokenize(brandName.get(e.item.brandId))])] }))
  }, [catalog])
  const results = query.trim() ? search(index, query).slice(0, 8) : []
  const brandOf = (id) => catalog.brands.find((b) => b.id === id)?.name || ''

  const pickDevice = async (d) => {
    setDevice(d)
    setQuery('')
    setRepairs({ state: 'loading', items: [], error: '' })
    const res = await getDeviceRepairsAdmin(d.id)
    if (!res.ok) return setRepairs({ state: 'error', items: [], error: res.error })
    const order = new Map(catalog.types.map((t) => [t.name, t.order ?? 0]))
    const items = res.repairs.filter((r) => !isDiagnose(r.name)).sort((a, b) => (order.get(a.name) ?? 999) - (order.get(b.name) ?? 999) || a.name.localeCompare(b.name, 'nl'))
    setRepairs({ state: 'ready', items, error: '' })
  }

  // De korting voor 2+ reparaties volgt automatisch, tenzij het bedrag met de hand is aangepast.
  const update = (patch) => {
    setQuote((q) => {
      const next = { ...q, ...patch }
      if (!next.discountTouched && 'lines' in patch) next.discount = next.lines.length >= 2 ? MULTI_REPAIR_DISCOUNT : 0
      return next
    })
    setDirty(true)
    setStatus((s) => (s.kind === 'idle' ? s : { kind: 'idle', message: '' }))
  }
  const addLine = (line) => update({ lines: [...quote.lines, line] })
  const patchLine = (i, patch) => update({ lines: quote.lines.map((l, k) => (k === i ? { ...l, ...patch } : l)) })
  const removeLine = (i) => update({ lines: quote.lines.filter((_, k) => k !== i) })

  const totals = computeTotals(quote.lines, quote.discount)
  const invalidPrice = quote.lines.some((l) => parseMoney(l.price) === null)
  const docQuote = {
    number: quote.number || 'Concept (nog niet opgeslagen)',
    createdAt: quote.createdAt,
    validUntil: quote.validUntil || new Date(Date.now() + quote.validDays * 86400000),
    customer: quote.customer,
    note: quote.note,
    lines: quote.lines.map((l) => ({ ...l, price: parseMoney(l.price) ?? 0 })),
    ...totals,
  }

  const persist = useCallback(async () => {
    if (invalidPrice) return setStatus({ kind: 'error', message: 'Controleer de prijzen: alleen getallen van 0 tot 10.000.' }), null
    setStatus({ kind: 'saving', message: 'Opslaan…' })
    const res = await saveQuote({ ...quote, lines: quote.lines.map((l) => ({ ...l, price: parseMoney(l.price) ?? 0 })) })
    if (!res.ok) return setStatus({ kind: 'error', message: res.error }), null
    setQuote((q) => ({ ...q, id: res.quote._id, number: res.quote.number, createdAt: res.quote.createdAt, validUntil: res.quote.validUntil, status: res.quote.status }))
    setDirty(false)
    setStatus({ kind: 'saved', message: `Offerte ${res.quote.number} opgeslagen` })
    refreshRecent()
    return res.quote
  }, [quote, invalidPrice, refreshRecent])

  const print = useReactToPrint({ contentRef: printRef, documentTitle: `Offerte ${quote.number || 'concept'}` })
  const onPrint = async () => {
    if (quote.lines.length === 0) return setStatus({ kind: 'error', message: 'Voeg eerst een reparatie toe.' })
    if (dirty || !quote.id) { const saved = await persist(); if (!saved) return }
    setTimeout(print, 50) // wacht tot het nieuwe offertenummer in het document staat
  }
  const onEmail = async () => {
    if (quote.lines.length === 0) return setStatus({ kind: 'error', message: 'Voeg eerst een reparatie toe.' })
    let saved = quote
    if (dirty || !quote.id) { saved = await persist(); if (!saved) return; saved = { id: saved._id } }
    setStatus({ kind: 'sending', message: 'Versturen…' })
    const res = await emailQuote(saved.id)
    setStatus(res.ok ? { kind: 'saved', message: `Offerte gemaild naar ${quote.customer.email}` } : { kind: 'error', message: res.error })
    if (res.ok) { setQuote((q) => ({ ...q, status: 'verzonden' })); refreshRecent() }
  }
  const open = async (id) => {
    const q = await loadQuote(id)
    if (!q) return setStatus({ kind: 'error', message: 'Offerte niet gevonden.' })
    setQuote({ ...blank(), id: q._id, number: q.number, createdAt: q.createdAt, validUntil: q.validUntil, status: q.status, customer: { name: q.customer?.name || '', email: q.customer?.email || '', phone: q.customer?.phone || '' }, note: q.note || '', lines: q.lines.map((l) => ({ ...l, price: String(l.price).replace('.', ',') })), discount: q.discount || 0, discountTouched: true })
    setDirty(false)
    setStatus({ kind: 'idle', message: '' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const reset = () => {
    if (dirty && !window.confirm('Niet-opgeslagen wijzigingen weggooien?')) return
    setQuote(blank())
    setDirty(false)
    setStatus({ kind: 'idle', message: '' })
  }
  const grouped = groupByCategory(repairs.items.filter((r) => showAll || repairOptions(r).some((o) => o.price > 0 || o.onRequest)))

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="space-y-6">
        <section className="rounded-xl border bg-white p-5">
          <h2 className="mb-3 text-lg font-bold">1. Toestel en reparaties</h2>
          <div className="relative">
            <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input className={`${field} pl-9`} placeholder="Zoek een toestel (bijv. iPhone 15 Pro)…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Zoek een toestel" />
            {results.length > 0 && (
              <ul className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-lg border bg-white shadow-lg">
                {results.map((d) => (
                  <li key={d.id}>
                    <button type="button" onClick={() => pickDevice(d)} className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-brand-tint">
                      <span className="font-medium">{d.name}</span>
                      <span className="text-xs text-gray-500">{brandOf(d.brandId)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {device && (
            <div className="mt-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{device.name}</p>
                <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-600">
                  <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} className="h-4 w-4 accent-[var(--primary)]" />
                  Ook reparaties zonder prijs tonen
                </label>
              </div>
              {repairs.state === 'loading' && <p className="flex items-center gap-2 text-sm text-gray-600"><Loader2 className="h-4 w-4 animate-spin" /> Reparaties laden…</p>}
              {repairs.state === 'error' && <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{repairs.error}</p>}
              {repairs.state === 'ready' && grouped.length === 0 && <p className="text-sm text-gray-600">Geen reparaties met een prijs voor dit toestel. Zet het vinkje aan of voeg een eigen regel toe.</p>}
              {grouped.map((group) => (
                <div key={group.id} className="mb-3">
                  <h3 className="mb-1 text-xs font-bold uppercase tracking-wide text-primary">{group.label}</h3>
                  <ul className="divide-y rounded-lg border">
                    {group.items.map((r) => (
                      <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                        <span className="text-sm font-medium">{repairTitle(r.name)}</span>
                        <span className="flex flex-wrap gap-2">
                          {repairOptions(r).map((o) => (
                            <PickButton key={o.name} repair={r} option={o} device={device} lines={quote.lines} onAdd={addLine} />
                          ))}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          <form
            className="mt-4 flex flex-wrap items-end gap-2 border-t pt-4"
            onSubmit={(e) => {
              e.preventDefault()
              const price = parseMoney(custom.price)
              if (!custom.name.trim() || price === null) return setStatus({ kind: 'error', message: 'Geef de eigen regel een omschrijving en een prijs.' })
              addLine({ name: custom.name.trim(), price: String(price).replace('.', ','), deviceName: device?.name || '', quality: '', warrantyMonths: null, custom: true })
              setCustom({ name: '', price: '' })
            }}
          >
            <div className="min-w-[12rem] flex-1">
              <label className="mb-1 block text-xs text-gray-600" htmlFor="custom-name">Eigen regel (bijv. onderdeel op maat)</label>
              <input id="custom-name" className={field} value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} />
            </div>
            <div className="w-28">
              <label className="mb-1 block text-xs text-gray-600" htmlFor="custom-price">Prijs (€)</label>
              <input id="custom-price" inputMode="decimal" className={field} value={custom.price} onChange={(e) => setCustom({ ...custom, price: e.target.value })} />
            </div>
            <button type="submit" className="inline-flex items-center gap-1 rounded-md border border-primary px-3 py-2 text-sm font-semibold text-primary hover:bg-brand-tint"><Plus className="h-4 w-4" /> Toevoegen</button>
          </form>
        </section>

        <section className="rounded-xl border bg-white p-5">
          <h2 className="mb-3 text-lg font-bold">2. Offerte</h2>
          {quote.lines.length === 0 ? (
            <p className="text-sm text-gray-600">Nog geen reparaties gekozen.</p>
          ) : (
            <ul className="divide-y">
              {quote.lines.map((l, i) => (
                <li key={i} className="flex flex-wrap items-center gap-3 py-2">
                  <div className="min-w-[12rem] flex-1 text-sm">
                    {l.deviceName && <span className="block text-xs text-gray-500">{l.deviceName}</span>}
                    <span className="font-medium">{l.name}</span>
                    {l.quality && <span className="text-gray-600"> ({l.quality})</span>}
                    {lineWarranty(l) && <span className="block text-xs text-gray-500">{lineWarranty(l)}</span>}
                  </div>
                  <div className="relative">
                    <span aria-hidden="true" className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-gray-500">€</span>
                    <input inputMode="decimal" aria-label={`Prijs ${l.name}`} aria-invalid={parseMoney(l.price) === null} value={l.price} onChange={(e) => patchLine(i, { price: e.target.value })} className={`w-28 rounded-md border py-1.5 pl-6 pr-2 text-sm ${parseMoney(l.price) === null ? 'border-red-500' : 'border-gray-300'}`} />
                  </div>
                  <button type="button" onClick={() => removeLine(i)} className="rounded p-1 text-red-500 hover:bg-red-50" aria-label={`${l.name} verwijderen`}><Trash2 className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t pt-3 text-sm">
            <label className="flex items-center gap-2">
              Korting (€)
              <input inputMode="decimal" className="w-24 rounded-md border border-gray-300 px-2 py-1.5" value={String(quote.discount).replace('.', ',')} onChange={(e) => update({ discount: parseMoney(e.target.value) ?? 0, discountTouched: true })} />
              <span className="text-xs text-gray-500">€{MULTI_REPAIR_DISCOUNT} vanaf 2 reparaties, aan te passen</span>
            </label>
            <p className="text-base font-bold">Totaal: <span className="text-primary">{euro(totals.total)}</span> <span className="text-xs font-normal text-gray-500">incl. BTW</span></p>
          </div>
        </section>

        <section className="rounded-xl border bg-white p-5">
          <h2 className="mb-3 text-lg font-bold">3. Klant</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {[['name', 'Naam'], ['email', 'E-mail'], ['phone', 'Telefoon']].map(([k, label]) => (
              <div key={k}>
                <label className="mb-1 block text-xs text-gray-600" htmlFor={`c-${k}`}>{label}</label>
                <input id={`c-${k}`} type={k === 'email' ? 'email' : 'text'} className={field} value={quote.customer[k]} onChange={(e) => update({ customer: { ...quote.customer, [k]: e.target.value } })} />
              </div>
            ))}
            <div>
              <label className="mb-1 block text-xs text-gray-600" htmlFor="c-days">Geldig</label>
              <select id="c-days" className={field} value={quote.validDays} disabled={!!quote.id} onChange={(e) => update({ validDays: Number(e.target.value) })}>
                {[7, 14, 30].map((d) => <option key={d} value={d}>{d} dagen</option>)}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-gray-600" htmlFor="c-note">Opmerking op de offerte</label>
              <textarea id="c-note" rows={3} className={field} value={quote.note} onChange={(e) => update({ note: e.target.value })} />
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={persist} disabled={busy || quote.lines.length === 0 || !dirty} className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-dark disabled:opacity-50">
            {status.kind === 'saving' && <Loader2 className="h-4 w-4 animate-spin" />} Opslaan
          </button>
          <button type="button" onClick={onPrint} disabled={busy} className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-gray-50"><Printer className="h-4 w-4" /> Printen / PDF</button>
          <button type="button" onClick={onEmail} disabled={busy || !quote.customer.email} title={quote.customer.email ? '' : 'Vul het e-mailadres van de klant in'} className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50">
            {status.kind === 'sending' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />} Mailen aan klant
          </button>
          <button type="button" onClick={reset} className="text-sm text-gray-600 underline hover:text-primary">Nieuwe offerte</button>
          <p role="status" aria-live="polite" className="text-sm">
            {status.kind === 'saved' && <span className="flex items-center gap-1.5 font-medium text-green-700"><Check className="h-4 w-4" />{status.message}</span>}
            {status.kind === 'error' && <span className="flex items-center gap-1.5 font-medium text-red-700"><AlertTriangle className="h-4 w-4" />{status.message}</span>}
            {(status.kind === 'saving' || status.kind === 'sending') && <span className="text-gray-600">{status.message}</span>}
            {status.kind === 'idle' && dirty && <span className="text-gray-600">Niet-opgeslagen wijzigingen</span>}
          </p>
        </div>

        <section className="rounded-xl border bg-white p-5">
          <h2 className="mb-3 text-lg font-bold">Eerdere offertes</h2>
          {recent.length === 0 ? <p className="text-sm text-gray-600">Nog geen offertes.</p> : (
            <ul className="divide-y text-sm">
              {recent.map((q) => (
                <li key={q._id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <button type="button" onClick={() => open(q._id)} className="text-left font-medium text-primary hover:underline">{q.number}</button>
                  <span className="min-w-[8rem] flex-1 text-gray-600">{q.customer?.name || '—'}</span>
                  <span className="font-semibold">{euro(q.total)}</span>
                  <select aria-label={`Status ${q.number}`} value={q.status} onChange={async (e) => { await setQuoteStatus(q._id, e.target.value); refreshRecent() }} className="rounded-md border border-gray-300 py-1 text-xs">
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <aside className="lg:sticky lg:top-4 lg:self-start">
        <p className="mb-2 text-sm font-semibold text-gray-600">Voorbeeld (zo wordt de offerte geprint of gemaild)</p>
        <div className="max-h-[80vh] overflow-auto rounded-xl border bg-gray-100 p-2">
          <div ref={printRef}><QuoteDocument quote={docQuote} /></div>
        </div>
      </aside>
    </div>
  )
}

function PickButton({ repair, option, device, lines, onAdd }) {
  const [price, setPrice] = useState('')
  const taken = lines.some((l) => l.repairId === repair.id && (l.quality || '') === option.name)
  const needsPrice = !(option.price > 0)
  const add = () => {
    const value = needsPrice ? parseMoney(price) : option.price
    if (value === null || (needsPrice && price.trim() === '')) return
    onAdd({ repairId: repair.id, deviceName: device.name, name: repairTitle(repair.name), quality: option.name, price: String(value).replace('.', ','), warrantyMonths: option.warrantyMonths, custom: needsPrice })
    setPrice('')
  }
  return (
    <span className="inline-flex items-center gap-1">
      {needsPrice && <input inputMode="decimal" aria-label={`Prijs ${repair.name} ${option.name}`} placeholder={option.onRequest ? 'Op aanvraag €' : '€'} value={price} onChange={(e) => setPrice(e.target.value)} className="w-24 rounded-md border border-gray-300 px-2 py-1 text-xs" />}
      <button type="button" disabled={taken} onClick={add} className="rounded-md border border-primary px-2.5 py-1 text-xs font-semibold text-primary hover:bg-brand-tint disabled:border-gray-200 disabled:text-gray-400">
        {taken ? 'Toegevoegd' : `+ ${option.name ? option.name + ' ' : ''}${option.price > 0 ? euro(option.price) : ''}`.trim()}
      </button>
    </span>
  )
}
