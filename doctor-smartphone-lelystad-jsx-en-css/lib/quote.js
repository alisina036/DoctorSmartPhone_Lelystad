// Gedeelde regels voor offertes (admin, afdruk en e-mail).
import { warrantyLabel } from "@/lib/repair-display"
import { siteConfig } from "@/config/siteConfig"

export const MULTI_REPAIR_DISCOUNT = 15 // zelfde regel als de wizard: vanaf 2 reparaties
export const VALID_DAYS = 14

export const euro = (n) => new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(Number(n) || 0)

export function computeTotals(lines, discount) {
  const subtotal = Math.round(lines.reduce((sum, l) => sum + (Number(l.price) || 0), 0) * 100) / 100
  const d = Math.min(Math.max(Number(discount) || 0, 0), subtotal)
  return { subtotal, discount: d, total: Math.round((subtotal - d) * 100) / 100 }
}

// Diensten (geen onderdeel vervangen) hebben geen garantietermijn.
const NO_WARRANTY = /waterschade|software|diagnose|onderzoek/i

/**
 * Garantie van een regel in woorden. Heeft de reparatie een eigen termijn, dan geldt die; anders de algemene garantie van de winkel
 * (siteConfig.warrantyMonths, als die is ingesteld). Diensten en eigen regels zonder termijn tonen niets.
 */
export function lineWarranty(line) {
  const own = warrantyLabel(line.warrantyMonths)
  if (own) return own
  if (!line.repairId || NO_WARRANTY.test(line.name || "")) return ""
  return warrantyLabel(siteConfig.warrantyMonths)
}

// Statussen van een offerte (opslag) en hoe ze op het scherm heten.
export const QUOTE_STATUSES = ["concept", "verzonden", "akkoord", "afgewezen"]
export const STATUS_LABEL = { concept: "Concept", verzonden: "Verzonden", akkoord: "Geaccepteerd", afgewezen: "Afgewezen" }
export const STATUS_STYLE = {
  concept: "bg-gray-100 text-gray-700",
  verzonden: "bg-blue-50 text-blue-800",
  akkoord: "bg-green-50 text-green-800",
  afgewezen: "bg-red-50 text-red-800",
}

// Offerte-aanvragen van klanten (publiek formulier).
export const REQUEST_STATUSES = ["nieuw", "opgepakt", "afgehandeld"]
export const REQUEST_LABEL = { nieuw: "Nieuw", opgepakt: "Opgepakt", afgehandeld: "Afgehandeld" }
export const REQUEST_STYLE = {
  nieuw: "bg-amber-50 text-amber-900",
  opgepakt: "bg-blue-50 text-blue-800",
  afgehandeld: "bg-gray-100 text-gray-700",
}
