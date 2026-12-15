'use client'

import { useState } from 'react'
import RepairIntakeForm from '@/components/admin/repair-intake-form'
import RepairOverview from '@/components/admin/repair-overview'

const TABS = [
  { id: 'overzicht', label: 'In de werkplaats' },
  { id: 'inname', label: 'Toestel innemen' },
]

/** Werkblad voor reparatietickets met twee tabbladen. Het getal op het eerste tabblad is het aantal toestellen dat nog bij ons ligt. */
export default function RepairWorkspace({ counts: initial = { open: 0, ready: 0 } }) {
  const [tab, setTab] = useState('overzicht')
  const [counts, setCounts] = useState(initial)
  const [refreshKey, setRefreshKey] = useState(0)

  return (
    <div>
      <h1 className="mt-2 text-2xl font-bold">Werkplaats</h1>
      <p className="mt-1 text-sm text-gray-600">Toestellen die klanten bij ons achterlaten, met automatische mails bij inname en als ze klaarliggen.</p>

      <div role="tablist" aria-label="Werkplaats" className="mt-4 flex gap-1 border-b">
        {TABS.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            aria-controls={`paneel-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-semibold ${tab === t.id ? 'border-primary text-primary' : 'border-transparent text-gray-600 hover:text-gray-900'}`}
          >
            {t.label}
            {t.id === 'overzicht' && counts.open > 0 && (
              <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground" aria-label={`${counts.open} toestellen, waarvan ${counts.ready} klaar`}>{counts.open}</span>
            )}
          </button>
        ))}
      </div>

      <div role="tabpanel" id="paneel-overzicht" aria-labelledby="tab-overzicht" hidden={tab !== 'overzicht'}>
        <RepairOverview onCounts={setCounts} refreshKey={refreshKey} />
      </div>
      <div role="tabpanel" id="paneel-inname" aria-labelledby="tab-inname" hidden={tab !== 'inname'}>
        <RepairIntakeForm onCreated={() => setRefreshKey((k) => k + 1)} />
      </div>
    </div>
  )
}
