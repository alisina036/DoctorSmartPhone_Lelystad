// Register van de schakelbare modules. Zuiver gegevensbestand (geen database, geen imports), zodat de proxy, de
// pagina's en de beheerpagina hetzelfde register gebruiken. Een nieuwe module toevoegen = één regel hier.
//
// paths: pagina's en API-routes die bij de module horen (een voorvoegsel dekt ook alles eronder).
// requires: modules die aan moeten staan om deze te laten werken.
// blockedMessage: tekst voor bezoekers als een publiek formulier achter de module uit staat.
export const MODULES = [
  {
    key: "kassa",
    label: "Kassa",
    description: "Kassasysteem: scannen, afrekenen en het verkoopoverzicht.",
    requires: ["voorraad"],
    paths: ["/admin/kassa", "/admin/verkoop", "/api/retail-sales", "/api/inventory/sales"],
  },
  {
    key: "voorraad",
    label: "Voorraad",
    description: "Voorraadbeheer, mutaties en waarschuwingen bij lage voorraad.",
    requires: [],
    paths: ["/admin/voorraad", "/admin/alerts", "/api/inventory"],
  },
  {
    key: "offerte",
    label: "Offertes",
    description: "Offerte-maker, overzicht en het publieke aanvraagformulier.",
    requires: [],
    paths: ["/admin/offerte", "/api/quote-requests"],
    blockedMessage: "Offerte aanvragen is tijdelijk niet mogelijk. Neem telefonisch of via WhatsApp contact met ons op.",
  },
  {
    key: "werkplaats",
    label: "Reparaties (werkplaats)",
    description: "Inname, status en klaarmeldingen van reparaties in de werkplaats.",
    requires: [],
    paths: ["/admin/werkplaats"],
  },
  {
    key: "afspraken",
    label: "Afspraken",
    description: "Afsprakenoverzicht en het afspraakformulier op de contactpagina.",
    requires: [],
    paths: ["/admin/afspraken", "/api/appointments"],
    blockedMessage: "Afspraken maken is tijdelijk niet mogelijk. Neem telefonisch of via WhatsApp contact met ons op.",
  },
  {
    key: "notificaties",
    label: "Notificaties",
    description: "Meldingenbel in de navbar (nieuwe afspraken, aanvragen, voorraadwaarschuwingen).",
    requires: [],
    paths: ["/api/admin/notifications"],
  },
]

export const MODULE_KEYS = MODULES.map((m) => m.key)
export const moduleByKey = (key) => MODULES.find((m) => m.key === key) || null

/** Alles aan: de standaard, en wat geldt als er nog niets is opgeslagen. */
export const defaultFlags = () => Object.fromEntries(MODULE_KEYS.map((k) => [k, true]))

/** Welke module hoort bij dit pad? De langste overeenkomst wint (/api/inventory/sales valt onder kassa). */
export function moduleForPath(pathname) {
  let best = null
  let bestLen = -1
  for (const m of MODULES) {
    for (const p of m.paths) {
      if ((pathname === p || pathname.startsWith(p + "/")) && p.length > bestLen) {
        best = m.key
        bestLen = p.length
      }
    }
  }
  return best
}

/** Maakt van willekeurige invoer een geldige vlaggenset: onbekende sleutels weg, afhankelijkheden afgedwongen. */
export function normalizeFlags(input) {
  const flags = defaultFlags()
  for (const k of MODULE_KEYS) if (input && typeof input[k] === "boolean") flags[k] = input[k]
  // Een module zonder zijn vereisten werkt niet: die gaat dan ook uit.
  for (let i = 0; i < MODULES.length; i++) {
    for (const m of MODULES) if (flags[m.key] && m.requires.some((r) => !flags[r])) flags[m.key] = false
  }
  return flags
}
