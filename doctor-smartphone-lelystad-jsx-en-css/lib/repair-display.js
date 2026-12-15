// Gedeelde regels voor het tonen van reparaties (wizard, prijslijsten, offerte en admin).
// Een reparatie heeft óf kwaliteitsopties (origineel, premium, basic, ...) óf één standaardprijs.

export const isDiagnose = (name) => /diagnose|onderzoek/i.test(name || "")

/** Weergavenaam: de diagnose heet in de database "Onderzoek", klanten kennen hem als "Gratis diagnose". */
export const repairTitle = (name) => (isDiagnose(name) ? "Gratis diagnose" : name)

// Volgorde van kwaliteiten: origineel, premium, basic, kopie, de rest.
export const qualityRank = (name) => (/^origineel/i.test(name) ? 0 : /premium/i.test(name) ? 1 : /basic/i.test(name) ? 2 : /kopie|copy/i.test(name) ? 3 : 4)

const isOriginal = (name) => /^origineel/i.test(name || "")

/** Garantietermijn in woorden, of "" als er geen termijn vermeld wordt. */
export function warrantyLabel(months) {
  const m = Number(months)
  if (!m) return ""
  if (m === 12) return "1 jaar garantie"
  if (m % 12 === 0) return `${m / 12} jaar garantie`
  return `${m} maanden garantie`
}

/** Opties van een reparatie: de ingeschakelde kwaliteiten, of één optie zonder naam. */
export function repairOptions(repair) {
  const qualities = (repair.qualities || []).filter((q) => q.enabled !== false)
  if (qualities.length) {
    return [...qualities]
      .sort((a, b) => qualityRank(a.name) - qualityRank(b.name))
      .map((q) => ({
      name: q.name,
      price: Number(q.price || 0),
      onRequest: !!q.onRequest,
      warrantyMonths: q.warrantyMonths ?? null,
      original: isOriginal(q.name),
    }))
  }
  // Oudere gegevens kennen alleen schermkwaliteiten.
  const legacy = /^(Scherm vervangen|Beeldscherm en glas)$/.test(repair.name) ? (repair.screenQualities || []).filter((q) => q.enabled) : []
  if (legacy.length > 1) {
    return legacy.map((q) => ({ name: q.name, price: Number(q.price || 0), onRequest: false, warrantyMonths: null, original: isOriginal(q.name) }))
  }
  return [{ name: "", price: Number(repair.price || 0), onRequest: !!repair.onRequest, warrantyMonths: repair.warrantyMonths ?? null, original: false }]
}

/**
 * Wat de bezoeker ziet. Bij Doctor SmartPhone Lelystad blijft elke reparatie zichtbaar: prijs 0 betekent
 * "Op aanvraag" (bijv. schermen die nog niet zijn ingevuld, of onderdelen die niet op voorraad zijn).
 */
export const isVisibleRepair = () => true

/** "price" (bedrag), "free" (gratis diagnose) of "request" (op aanvraag). */
export function priceKind(option, repairName) {
  if (option.price > 0) return "price"
  return isDiagnose(repairName) ? "free" : "request"
}

/** Laagste prijs boven nul, voor "vanaf"-weergave. */
export function lowestPrice(options) {
  const prices = options.map((o) => o.price).filter((p) => p > 0)
  return prices.length ? Math.min(...prices) : 0
}
