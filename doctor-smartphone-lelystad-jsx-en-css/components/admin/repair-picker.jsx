'use client'

import { useEffect, useMemo, useState } from 'react'
import { Loader2, Plus, Search } from 'lucide-react'
import { fetchBundle } from '@/lib/catalog-client'
import { createIndex, search, tokenize } from '@/lib/fuzzy'
import { getDeviceRepairsAdmin } from '@/app/admin/actions'
import { groupByCategory } from '@/lib/repair-categories'
import { isDiagnose, repairOptions, repairTitle } from '@/lib/repair-display'
import { euro } from '@/lib/quote'

const field = 'w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary'
export const parseMoney = (t) => {
  const n = Number(String(t ?? '').trim().replace(',', '.'))
  return Number.isFinite(n) && n >= 0 && n <= 10000 ? Math.round(n * 100) / 100 : null
}

/**
 * Toestel zoeken in de catalogus en reparaties met prijs kiezen. Gebruikt dezelfde gebundelde catalogus als de rest van de site
 * (één aanvraag, daarna uit het geheugen) en haalt alleen de reparaties van het gekozen toestel op.
 * `onDevice({ id, name })` meldt het gekozen toestel; `onAdd(line)` een gekozen reparatie ({ repairId, name, quality, price, custom }).
 */
export default function RepairPicker({ lines, onDevice, onAdd, onError }) {
  const [catalog, setCatalog] = useState({ brands: [], devices: [], types: [] })
  const [query, setQuery] = useState('')
  const [device, setDevice] = useState(null)
  const [repairs, setRepairs] = useState({ state: 'idle', items: [], error: '' })
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    fetchBundle()
      .then((b) => setCatalog({ brands: b.brands || [], devices: b.devices || [], types: b.repairTypes || [] }))
      .catch(() => onError?.('De toestellenlijst kon niet worden geladen. Je kunt het toestel ook zelf invullen.'))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const index = useMemo(() => {
    const brandName = new Map(catalog.brands.map((b) => [b.id, b.name]))
    return createIndex(catalog.devices, (d) => d.name, (d) => d.brandId).map((e) => ({ ...e, words: [...new Set([...e.words, ...tokenize(brandName.get(e.item.brandId))])] }))
  }, [catalog])
  const results = query.trim() ? search(index, query).slice(0, 8) : []
  const brandOf = (id) => catalog.brands.find((b) => b.id === id)?.name || ''

  const pick = async (d) => {
    setDevice(d)
    setQuery('')
    onDevice?.({ id: d.id, name: d.name })
    setRepairs({ state: 'loading', items: [], error: '' })
    const res = await getDeviceRepairsAdmin(d.id)
    if (!res.ok) return setRepairs({ state: 'error', items: [], error: res.error })
    const order = new Map(catalog.types.map((t) => [t.name, t.order ?? 0]))
    const items = res.repairs.filter((r) => !isDiagnose(r.name)).sort((a, b) => (order.get(a.name) ?? 999) - (order.get(b.name) ?? 999) || a.name.localeCompare(b.name, 'nl'))
    setRepairs({ state: 'ready', items, error: '' })
  }

  const grouped = groupByCategory(repairs.items.filter((r) => showAll || repairOptions(r).some((o) => o.price > 0 || o.onRequest)))

  return (
    <div>
      <div className="relative">
        <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input className={`${field} pl-9`} placeholder="Zoek in de catalogus (bijv. iPhone 15 Pro) voor de reparatielijst…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Zoek een toestel in de catalogus" />
        {results.length > 0 && (
          <ul className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-lg border bg-white shadow-lg">
            {results.map((d) => (
              <li key={d.id}>
                <button type="button" onClick={() => pick(d)} className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-brand-tint">
                  <span className="font-medium">{d.name}</span>
                  <span className="text-xs text-gray-500">{brandOf(d.brandId)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {device && (
        <div className="mt-3">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">Reparaties voor {device.name}</p>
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
                        <PickButton key={o.name} repair={r} option={o} lines={lines} onAdd={onAdd} />
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function PickButton({ repair, option, lines, onAdd }) {
  const [price, setPrice] = useState('')
  const taken = lines.some((l) => l.repairId === repair.id && (l.quality || '') === option.name)
  const needsPrice = !(option.price > 0)
  const add = () => {
    const value = needsPrice ? parseMoney(price) : option.price
    if (value === null || (needsPrice && price.trim() === '')) return
    onAdd({ repairId: repair.id, name: repairTitle(repair.name), quality: option.name, price: String(value).replace('.', ','), custom: needsPrice })
    setPrice('')
  }
  return (
    <span className="inline-flex items-center gap-1">
      {needsPrice && <input inputMode="decimal" aria-label={`Prijs ${repair.name} ${option.name}`} placeholder={option.onRequest ? 'Op aanvraag €' : '€'} value={price} onChange={(e) => setPrice(e.target.value)} className="w-24 rounded-md border border-gray-300 px-2 py-1 text-xs" />}
      <button type="button" disabled={taken} onClick={add} className="inline-flex items-center gap-1 rounded-md border border-primary px-2.5 py-1 text-xs font-semibold text-primary hover:bg-brand-tint disabled:border-gray-200 disabled:text-gray-400">
        {!taken && <Plus className="h-3 w-3" aria-hidden="true" />}
        {taken ? 'Toegevoegd' : `${option.name ? option.name + ' ' : ''}${option.price > 0 ? euro(option.price) : ''}`.trim() || 'Toevoegen'}
      </button>
    </span>
  )
}
