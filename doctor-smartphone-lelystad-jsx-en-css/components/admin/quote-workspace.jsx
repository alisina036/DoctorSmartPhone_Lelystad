'use client'

import { useCallback, useState } from 'react'
import QuoteBuilder from '@/components/admin/quote-builder'
import QuoteOverview from '@/components/admin/quote-overview'
import QuoteRequests from '@/components/admin/quote-requests'

const TABS = [
  { id: 'nieuw', label: 'Offerte maken' },
  { id: 'overzicht', label: 'Overzicht' },
  { id: 'aanvragen', label: 'Aanvragen' },
]

/** Werkblad met drie tabbladen. De offerte-maker blijft geladen, zodat een concept niet verdwijnt als je even kijkt in het overzicht. */
export default function QuoteWorkspace({ newRequests = 0 }) {
  const [tab, setTab] = useState('nieuw')
  const [command, setCommand] = useState(null)
  const [openRequests, setOpenRequests] = useState(newRequests)

  const send = (cmd) => {
    setCommand({ ...cmd, nonce: Date.now() })
    setTab('nieuw')
  }
  const onChanged = useCallback(() => {}, [])

  return (
    <div className="mt-6">
      <div role="tablist" aria-label="Offertes" className="inline-flex rounded-xl bg-gray-100 p-1">
        {TABS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-selected={tab === id}
            aria-controls={`paneel-${id}`}
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
              tab === id ? 'bg-white text-primary shadow-sm' : 'text-gray-600 hover:text-primary'
            }`}
          >
            {label}
            {id === 'aanvragen' && openRequests > 0 && (
              <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground" aria-label={`${openRequests} nieuwe aanvragen`}>
                {openRequests}
              </span>
            )}
          </button>
        ))}
      </div>

      <div id="paneel-nieuw" role="tabpanel" aria-labelledby="tab-nieuw" hidden={tab !== 'nieuw'}>
        <QuoteBuilder command={command} onChanged={onChanged} />
      </div>
      {tab === 'overzicht' && (
        <div id="paneel-overzicht" role="tabpanel" aria-labelledby="tab-overzicht">
          <QuoteOverview onOpen={(id) => send({ type: 'open', id })} />
        </div>
      )}
      {tab === 'aanvragen' && (
        <div id="paneel-aanvragen" role="tabpanel" aria-labelledby="tab-aanvragen">
          <QuoteRequests
            onCount={setOpenRequests}
            onMakeQuote={(req) =>
              send({
                type: 'prefill',
                customer: { name: req.name, email: req.email, phone: req.phone },
                note: [req.device && `Toestel: ${req.device}`, req.repair && `Gevraagd: ${req.repair}`, req.company && `Bedrijf/verzekering: ${req.company}`, req.message]
                  .filter(Boolean)
                  .join('\n'),
              })
            }
          />
        </div>
      )}
    </div>
  )
}
