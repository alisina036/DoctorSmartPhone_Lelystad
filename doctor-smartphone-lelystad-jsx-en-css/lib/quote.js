// Gedeelde regels voor offertes (admin, afdruk en e-mail).
import { warrantyLabel } from "@/lib/repair-display"

export const MULTI_REPAIR_DISCOUNT = 15 // zelfde regel als de wizard: vanaf 2 reparaties
export const VALID_DAYS = 14

export const euro = (n) => new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(Number(n) || 0)

export function computeTotals(lines, discount) {
  const subtotal = Math.round(lines.reduce((sum, l) => sum + (Number(l.price) || 0), 0) * 100) / 100
  const d = Math.min(Math.max(Number(discount) || 0, 0), subtotal)
  return { subtotal, discount: d, total: Math.round((subtotal - d) * 100) / 100 }
}

/** Garantie van een regel in woorden, "" als er geen termijn is (diensten, eigen regels zonder termijn). */
export const lineWarranty = (line) => warrantyLabel(line.warrantyMonths)
