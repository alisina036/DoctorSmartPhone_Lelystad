'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AlertTriangle, Check, Loader2, Search, Trash2, X } from 'lucide-react'
import { getDeviceRepairsAdmin, saveDeviceRepairs } from '@/app/admin/actions'
import { groupByCategory } from '@/lib/repair-categories'
import { isDiagnose, qualityRank, repairTitle } from '@/lib/repair-display'

const WARRANTY_OPTIONS = [
  ['', 'Geen termijn'],
  ['3', '3 maanden'],
  ['6', '6 maanden'],
  ['12', '1 jaar'],
  ['24', '2 jaar'],
]
const QUALITY_PRESETS = [
  { name: 'Origineel', warrantyMonths: '12' },
  { name: 'Premium (niet-origineel)', warrantyMonths: '3' },
  { name: 'Basic (niet-origineel)', warrantyMonths: '3' },
  { name: 'Kopie (Klasse A)', warrantyMonths: '3' },
]

// Prijsveld: leeg = 0. Komma en punt zijn beide goed.
const parsePrice = (text) => {
  const t = String(text ?? '').trim().replace(',', '.')
  if (t === '') return 0
  const n = Number(t)
  return Number.isFinite(n) && n >= 0 && n <= 10000 ? Math.round(n * 100) / 100 : null
}
const show = (n) => (Number(n) > 0 ? String(n).replace('.', ',') : '')

const toRow = (repair) => ({
  id: repair.id,
  name: repair.name,
  order: repair.order ?? 0,
  price: show(repair.price),
  onRequest: !!repair.onRequest,
  warrantyMonths: repair.warrantyMonths == null ? '' : String(repair.warrantyMonths),
  qualities: [...(repair.qualities?.length ? repair.qualities : repair.screenQualities || [])].sort((a, b) => qualityRank(a.name) - qualityRank(b.name)).map((q) => ({
    name: q.name,
    price: show(q.price),
    enabled: q.enabled !== false,
    onRequest: !!q.onRequest,
    warrantyMonths: q.warrantyMonths == null ? '' : String(q.warrantyMonths),
  })),
})

const signature = (row) =>
  JSON.stringify([parsePrice(row.price), row.onRequest, row.warrantyMonths, row.qualities.map((q) => [q.name, parsePrice(q.price), q.enabled, q.onRequest, q.warrantyMonths])])

const isInvalid = (row) => parsePrice(row.price) === null || row.qualities.some((q) => parsePrice(q.price) === null)

const isPriced = (row) =>
  row.qualities.length ? row.qualities.some((q) => q.enabled && ((parsePrice(q.price) ?? 0) > 0 || q.onRequest)) : (parsePrice(row.price) ?? 0) > 0 || row.onRequest

const toPayload = (row) => ({
  id: row.id,
  price: parsePrice(row.price) ?? 0,
  onRequest: row.onRequest,
  warrantyMonths: row.warrantyMonths === '' ? null : Number(row.warrantyMonths),
  qualities: row.qualities.map((q) => ({
    name: q.name,
    price: parsePrice(q.price) ?? 0,
    enabled: q.enabled,
    onRequest: q.onRequest,
    warrantyMonths: q.warrantyMonths === '' ? null : Number(q.warrantyMonths),
  })),
})

/**
 * Prijzen van één toestel in een brede slide-over, gegroepeerd in dezelfde categorieën als de reparatiewizard.
 * Alle wijzigingen worden met één klik (of Ctrl+S) in één keer opgeslagen.
 */
export default function DeviceRepairsDrawer({ device, repairTypes = [], onClose, onSaved }) {
  const [load, setLoad] = useState({ state: 'loading', error: '' })
  const [rows, setRows] = useState([])
  const baseline = useRef(new Map()) // id -> handtekening van de opgeslagen staat
  const [status, setStatus] = useState({ kind: 'idle', message: '' })
  const [query, setQuery] = useState('')
  const [onlyEmpty, setOnlyEmpty] = useState(false)
  const saving = status.kind === 'saving'

  const typeByName = useMemo(() => new Map(repairTypes.map((t) => [t.name, t])), [repairTypes])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const result = await getDeviceRepairsAdmin(device.id)
      if (cancelled) return
      if (!result.ok) return setLoad({ state: 'error', error: result.error })
      const typeOrder = new Map(repairTypes.map((t) => [t.name, t.order ?? 0]))
      const next = result.repairs
        .map(toRow)
        .sort((a, b) => (typeOrder.get(a.name) ?? 999) - (typeOrder.get(b.name) ?? 999) || a.name.localeCompare(b.name, 'nl'))
      baseline.current = new Map(next.map((r) => [r.id, signature(r)]))
      setRows(next)
      setLoad({ state: 'ready', error: '' })
    })()
    return () => {
      cancelled = true
    }
  }, [device.id, repairTypes])

  const dirtyRows = rows.filter((r) => baseline.current.get(r.id) !== signature(r))
  const invalidRows = rows.filter(isInvalid)
  const pricedCount = rows.filter((r) => !isDiagnose(r.name) && isPriced(r)).length
  const totalCount = rows.filter((r) => !isDiagnose(r.name)).length

  const update = useCallback((id, patch) => {
    setRows((current) => current.map((r) => (r.id === id ? { ...r, ...patch } : r)))
    setStatus((s) => (s.kind === 'saved' || s.kind === 'error' ? { kind: 'idle', message: '' } : s))
  }, [])
  const updateQuality = (row, index, patch) => update(row.id, { qualities: row.qualities.map((q, i) => (i === index ? { ...q, ...patch } : q)) })

  const save = useCallback(async () => {
    if (saving || dirtyRows.length === 0) return
    if (invalidRows.length) return setStatus({ kind: 'error', message: `Controleer de prijzen van ${invalidRows.length} reparatie(s): alleen getallen van 0 tot 10.000.` })
    setStatus({ kind: 'saving', message: 'Opslaan…' })
    try {
      const result = await saveDeviceRepairs(device.id, dirtyRows.map(toPayload))
      if (!result.ok) return setStatus({ kind: 'error', message: result.error })
      for (const row of dirtyRows) baseline.current.set(row.id, signature(row))
      setRows((current) => [...current]) // opnieuw tekenen met de nieuwe basislijn
      onSaved?.(device.id, rows.filter((r) => !isDiagnose(r.name) && isPriced(r)).length)
      setStatus({ kind: 'saved', message: `${result.saved} ${result.saved === 1 ? 'reparatie' : 'reparaties'} opgeslagen` })
    } catch {
      setStatus({ kind: 'error', message: 'Opslaan is mislukt (geen verbinding?). Je invoer is bewaard, probeer het opnieuw.' })
    }
  }, [saving, dirtyRows, invalidRows.length, device.id, rows, onSaved])

  const requestClose = useCallback(() => {
    if (dirtyRows.length && !window.confirm('Je hebt niet-opgeslagen wijzigingen. Toch sluiten?')) return
    onClose()
  }, [dirtyRows.length, onClose])

  // Ctrl/Cmd+S slaat op, Esc sluit; bij onopgeslagen werk waarschuwt de browser bij verlaten.
  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        save()
      } else if (event.key === 'Escape') requestClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [save, requestClose])
  useEffect(() => {
    if (!dirtyRows.length) return
    const warn = (event) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirtyRows.length])
  useEffect(() => {
    if (status.kind !== 'saved') return
    const t = setTimeout(() => setStatus({ kind: 'idle', message: '' }), 5000)
    return () => clearTimeout(t)
  }, [status])

  const visibleRows = rows.filter((row) => {
    if (query.trim() && !repairTitle(row.name).toLowerCase().includes(query.trim().toLowerCase())) return false
    if (onlyEmpty && (isDiagnose(row.name) || isPriced(row))) return false
    return true
  })
  const groups = groupByCategory(visibleRows)

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onMouseDown={(e) => e.target === e.currentTarget && requestClose()}>
      <aside role="dialog" aria-modal="true" aria-label={`Prijzen ${device.name}`} className="flex h-full w-full max-w-5xl flex-col bg-white shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b bg-gray-50 px-6 py-4">
          <div>
            <h2 className="text-xl font-bold">Prijzen: {device.name}</h2>
            <p className="text-sm text-gray-600">
              {load.state === 'ready' ? `${pricedCount} van ${totalCount} prijzen ingevuld` : 'Laden…'} · Zelfde categorieën als de wizard op de homepage
            </p>
          </div>
          <button type="button" onClick={requestClose} className="rounded-full p-2 hover:bg-gray-200" aria-label="Sluiten">
            <X className="h-6 w-6" />
          </button>
        </header>

        <div className="flex flex-wrap items-center gap-3 border-b px-6 py-3">
          <div className="relative min-w-[14rem] flex-1">
            <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Zoek een reparatie…"
              aria-label="Zoek een reparatie"
              className="w-full rounded-md border border-gray-300 py-2 pl-9 pr-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={onlyEmpty} onChange={(e) => setOnlyEmpty(e.target.checked)} className="h-4 w-4 accent-[var(--primary)]" />
            Alleen zonder prijs
          </label>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {load.state === 'loading' && (
            <p className="flex items-center gap-2 py-10 text-gray-600">
              <Loader2 className="h-5 w-5 animate-spin" /> Prijzen laden…
            </p>
          )}
          {load.state === 'error' && <p className="rounded-md bg-red-50 p-4 text-red-700">{load.error}</p>}
          {load.state === 'ready' && groups.length === 0 && <p className="py-10 text-center text-gray-500">Geen reparaties gevonden.</p>}
          {load.state === 'ready' &&
            groups.map((group) => {
              const done = group.items.filter((r) => !isDiagnose(r.name) && isPriced(r)).length
              const total = group.items.filter((r) => !isDiagnose(r.name)).length
              return (
                <section key={group.id} className="mb-6">
                  <h3 className="sticky top-0 z-10 flex items-center justify-between bg-white py-2 text-sm font-bold uppercase tracking-wide text-primary">
                    {group.label}
                    <span className="text-xs font-normal normal-case text-gray-500">{total ? `${done}/${total} ingevuld` : ''}</span>
                  </h3>
                  <ul className="space-y-2">
                    {group.items.map((row) => (
                      <RepairRow
                        key={row.id}
                        row={row}
                        icon={typeByName.get(row.name)?.imageUrl}
                        dirty={baseline.current.get(row.id) !== signature(row)}
                        disabled={saving}
                        onChange={(patch) => update(row.id, patch)}
                        onQuality={(index, patch) => updateQuality(row, index, patch)}
                      />
                    ))}
                  </ul>
                </section>
              )
            })}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t bg-gray-50 px-6 py-3">
          <p role="status" aria-live="polite" className="flex min-h-[1.5rem] items-center gap-2 text-sm">
            {status.kind === 'saving' && (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> {status.message}
              </>
            )}
            {status.kind === 'saved' && (
              <span className="flex items-center gap-2 font-medium text-green-700">
                <Check className="h-4 w-4" /> {status.message}
              </span>
            )}
            {status.kind === 'error' && (
              <span className="flex items-center gap-2 font-medium text-red-700">
                <AlertTriangle className="h-4 w-4" /> {status.message}
              </span>
            )}
            {status.kind === 'idle' && <span className="text-gray-600">{dirtyRows.length ? `${dirtyRows.length} niet-opgeslagen ${dirtyRows.length === 1 ? 'wijziging' : 'wijzigingen'}` : 'Alles is opgeslagen'}</span>}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={requestClose} className="rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium hover:bg-gray-100">
              Sluiten
            </button>
            <button
              type="button"
              onClick={save}
              disabled={saving || dirtyRows.length === 0}
              className="inline-flex items-center gap-2 rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Opslaan…' : dirtyRows.length ? `Opslaan (${dirtyRows.length})` : 'Opslaan'}
            </button>
          </div>
        </footer>
      </aside>
    </div>
  )
}

const inputClass = (invalid) =>
  `w-24 rounded-md border py-1.5 pl-6 pr-2 text-sm focus:outline-none focus:ring-1 ${invalid ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:border-primary focus:ring-primary'}`

function PriceField({ value, onChange, disabled, label }) {
  const invalid = parsePrice(value) === null
  return (
    <div className="relative">
      <span aria-hidden="true" className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm text-gray-500">€</span>
      <input
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        placeholder="0"
        aria-label={label}
        aria-invalid={invalid}
        className={inputClass(invalid)}
      />
    </div>
  )
}

function WarrantySelect({ value, onChange, disabled, label }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      aria-label={label}
      className="rounded-md border border-gray-300 bg-white py-1.5 pl-2 pr-6 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
    >
      {WARRANTY_OPTIONS.map(([v, text]) => (
        <option key={v} value={v}>
          {text}
        </option>
      ))}
      {value !== '' && !WARRANTY_OPTIONS.some(([v]) => v === value) && <option value={value}>{value} maanden</option>}
    </select>
  )
}

function RepairRow({ row, icon, dirty, disabled, onChange, onQuality }) {
  const diagnose = isDiagnose(row.name)
  const hasQualities = row.qualities.length > 0
  const used = new Set(row.qualities.map((q) => q.name.toLowerCase()))

  const addQuality = (preset) => {
    // De eerste kwaliteit neemt de huidige prijs over.
    const first = !hasQualities
    onChange({
      qualities: [
        ...row.qualities,
        { name: preset.name, price: first ? row.price : '', enabled: true, onRequest: first ? row.onRequest : false, warrantyMonths: preset.warrantyMonths },
      ],
      ...(first ? { price: '', onRequest: false, warrantyMonths: '' } : {}),
    })
  }
  const removeQuality = (index) => {
    const qualities = row.qualities.filter((_, i) => i !== index)
    // Blijft er één over, dan wordt het weer een gewone prijs.
    onChange(qualities.length === 1 ? { qualities: [], price: qualities[0].price, onRequest: qualities[0].onRequest, warrantyMonths: qualities[0].warrantyMonths } : { qualities })
  }

  return (
    <li className={`rounded-lg border p-3 ${dirty ? 'border-primary bg-brand-tint' : 'border-gray-200 bg-white'}`}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex min-w-[12rem] flex-1 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-gray-50">
            {icon ? <img src={icon} alt="" className="h-full w-full object-contain" /> : null}
          </div>
          <span className="text-sm font-semibold leading-tight">{repairTitle(row.name)}</span>
        </div>

        {diagnose && <span className="text-sm text-gray-600">Gratis, altijd inbegrepen</span>}

        {!diagnose && !hasQualities && (
          <div className="flex flex-wrap items-center gap-3">
            <PriceField value={row.price} onChange={(price) => onChange({ price, ...(parsePrice(price) > 0 ? { onRequest: false } : {}) })} disabled={disabled} label={`Prijs ${row.name}`} />
            <label className="flex cursor-pointer items-center gap-1.5 text-sm">
              <input
                type="checkbox"
                checked={row.onRequest}
                disabled={disabled || (parsePrice(row.price) ?? 0) > 0}
                onChange={(e) => onChange({ onRequest: e.target.checked })}
                className="h-4 w-4 accent-[var(--primary)]"
              />
              Op aanvraag
            </label>
            <WarrantySelect value={row.warrantyMonths} onChange={(warrantyMonths) => onChange({ warrantyMonths })} disabled={disabled} label={`Garantie ${row.name}`} />
          </div>
        )}

        {!diagnose && (
          <select
            value=""
            disabled={disabled}
            onChange={(e) => {
              const preset = QUALITY_PRESETS.find((p) => p.name === e.target.value)
              if (preset) addQuality(preset)
            }}
            aria-label={`Kwaliteit toevoegen aan ${row.name}`}
            className="rounded-md border border-dashed border-gray-400 bg-white py-1.5 pl-2 pr-6 text-sm text-gray-700 focus:border-primary focus:outline-none"
          >
            <option value="">+ Kwaliteit</option>
            {QUALITY_PRESETS.filter((p) => !used.has(p.name.toLowerCase())).map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {hasQualities && (
        <ul className="mt-3 space-y-2 border-t border-dashed pt-3">
          {row.qualities.map((q, index) => (
            <li key={q.name} className={`flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md bg-gray-50 px-3 py-2 ${q.enabled ? '' : 'opacity-60'}`}>
              <label className="flex min-w-[12rem] flex-1 cursor-pointer items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  checked={q.enabled}
                  disabled={disabled}
                  onChange={(e) => onQuality(index, { enabled: e.target.checked })}
                  className="h-4 w-4 accent-[var(--primary)]"
                  aria-label={`${q.name} tonen`}
                />
                {q.name}
              </label>
              <PriceField value={q.price} onChange={(price) => onQuality(index, { price, ...(parsePrice(price) > 0 ? { onRequest: false } : {}) })} disabled={disabled} label={`Prijs ${row.name} ${q.name}`} />
              <label className="flex cursor-pointer items-center gap-1.5 text-sm">
                <input
                  type="checkbox"
                  checked={q.onRequest}
                  disabled={disabled || (parsePrice(q.price) ?? 0) > 0}
                  onChange={(e) => onQuality(index, { onRequest: e.target.checked })}
                  className="h-4 w-4 accent-[var(--primary)]"
                />
                Op aanvraag
              </label>
              <WarrantySelect value={q.warrantyMonths} onChange={(warrantyMonths) => onQuality(index, { warrantyMonths })} disabled={disabled} label={`Garantie ${row.name} ${q.name}`} />
              <button type="button" disabled={disabled} onClick={() => removeQuality(index)} className="rounded p-1 text-red-500 hover:bg-red-50 hover:text-red-700" title={`${q.name} verwijderen`}>
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}
