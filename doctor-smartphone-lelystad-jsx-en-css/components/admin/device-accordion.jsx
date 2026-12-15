'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ChevronDown, ChevronUp, Edit2, Search, Smartphone, Tablet, Trash2, Wrench } from 'lucide-react'
import { deleteDevice, reorderItem } from '@/app/admin/actions'
import DeviceRepairsDrawer from '@/components/admin/device-repairs-drawer'
import CollapsibleGroup from '@/components/collapsible-group'
import DeviceImage from '@/components/device-image'
import { createIndex, search } from '@/lib/fuzzy'
import { Input } from '@/components/ui/input'
import BrandLogo from '@/components/brand-logo'

const BACK = '/admin?tab=toestellen&sortDevices=order'

/** Toestellen per merk, standaard ingeklapt, met zoeken over alle merken. */
export default function DeviceAccordion({ groups, repairTypes = [], pricedByDevice = {} }) {
  const [open, setOpen] = useState({})
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null) // toestel waarvan het prijzenpaneel openstaat
  const [priced, setPriced] = useState(pricedByDevice) // bijgewerkt na opslaan, zonder paginaverversing
  const [onlyEmpty, setOnlyEmpty] = useState(false)
  const totalTypes = repairTypes.filter((t) => !/diagnose|onderzoek/i.test(t.name)).length
  const searching = query.trim() !== ''

  const index = useMemo(
    () =>
      createIndex(
        groups.flatMap((group) => group.devices.map((device) => ({ device, group }))),
        ({ device, group }) => `${group.label} ${device.name}`,
        ({ group }) => group.key,
      ),
    [groups],
  )

  // Bij zoeken: merken in volgorde van hun beste treffer, met binnen het merk de beste eerst.
  let visible = groups
  if (searching) {
    const found = new Map()
    for (const { device, group } of search(index, query)) {
      if (!found.has(group.key)) found.set(group.key, { ...group, devices: [] })
      found.get(group.key).devices.push(device)
    }
    visible = [...found.values()]
  }
  if (onlyEmpty) {
    visible = visible.map((group) => ({ ...group, devices: group.devices.filter((d) => !(priced[d.id] > 0)) })).filter((group) => group.devices.length > 0)
  }

  return (
    <div className="space-y-2">
      <div className="relative max-w-md">
        <Search aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Zoek een toestel..."
          aria-label="Zoek een toestel"
          className="pl-9"
        />
      </div>
      <label className="flex w-fit cursor-pointer items-center gap-2 text-sm">
        <input type="checkbox" checked={onlyEmpty} onChange={(event) => setOnlyEmpty(event.target.checked)} className="h-4 w-4 accent-[var(--primary)]" />
        Alleen toestellen zonder prijzen
      </label>

      {searching && visible.length === 0 && <p className="text-sm text-gray-600">Geen toestel gevonden.</p>}

      {visible.map((group) => {
        const Icon = group.tablet ? Tablet : Smartphone
        const count = group.devices.length
        return (
          <CollapsibleGroup
            key={group.key}
            title={
              <span className="flex items-center gap-2">
                <BrandLogo brand={group.brand} className="h-6 w-14" />
                <Icon aria-hidden="true" className="h-4 w-4 text-primary" />
                {group.label} ({count} {count === 1 ? 'model' : 'modellen'})
              </span>
            }
            meta={group.tablet ? 'Tablet' : 'Telefoon'}
            // Tijdens het zoeken staan de treffers meteen open.
            open={searching || onlyEmpty || Boolean(open[group.key])}
            onToggle={() => setOpen((current) => ({ ...current, [group.key]: !current[group.key] }))}
          >
            {count === 0 ? (
              <p className="text-sm text-gray-600">Geen toestellen in dit merk.</p>
            ) : (
              <ul className="divide-y">
                {group.devices.map((device) => (
                  <li key={device.id} className="flex items-center gap-3 py-2">
                    <DeviceImage src={device.imageUrl} alt="" className="h-9 w-9 shrink-0 object-contain" />
                    <span className="min-w-0 flex-1 font-medium">{device.name}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${priced[device.id] > 0 ? 'bg-brand-tint text-primary-dark' : 'bg-gray-100 text-gray-500'}`}
                      title="Reparaties met een prijs"
                    >
                      {priced[device.id] || 0}/{totalTypes || '?'}
                    </span>
                    <Move device={device} direction="up" icon={ChevronUp} title="Omhoog" />
                    <Move device={device} direction="down" icon={ChevronDown} title="Omlaag" />
                    <Link
                      href={`/admin?tab=toestellen&editDeviceInfo=${device.id}`}
                      scroll={false}
                      className="p-1 text-primary hover:text-primary-dark"
                      title="Bewerken"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setEditing(device)}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm font-medium text-primary hover:bg-brand-tint"
                      title="Prijzen beheren"
                    >
                      <Wrench className="h-4 w-4" /> Prijzen
                    </button>
                    <form
                      action={deleteDevice}
                      onSubmit={(event) => {
                        if (!window.confirm(`${device.name} met alle prijzen verwijderen?`)) event.preventDefault()
                      }}
                    >
                      <input type="hidden" name="id" value={device.id} />
                      <button type="submit" className="p-1 text-red-500 hover:text-red-700" title="Verwijderen">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </CollapsibleGroup>
        )
      })}
      {editing && (
        <DeviceRepairsDrawer
          key={editing.id}
          device={editing}
          repairTypes={repairTypes}
          onClose={() => setEditing(null)}
          onSaved={(id, count) => setPriced((current) => ({ ...current, [id]: count }))}
        />
      )}
    </div>
  )
}

function Move({ device, direction, icon: Icon, title }) {
  return (
    <form action={reorderItem}>
      <input type="hidden" name="entity" value="device" />
      <input type="hidden" name="id" value={device.id} />
      <input type="hidden" name="direction" value={direction} />
      <input type="hidden" name="scopeKey" value="brandId" />
      <input type="hidden" name="scopeValue" value={device.brandId} />
      <input type="hidden" name="redirectTo" value={BACK} />
      <button type="submit" className="rounded p-1 hover:bg-gray-100" title={title}>
        <Icon className="h-4 w-4" />
      </button>
    </form>
  )
}
