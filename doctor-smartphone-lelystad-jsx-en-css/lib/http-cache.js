// Cache-headers voor de publieke catalogus-API, zodat Netlify's CDN herhaalde aanvragen zelf beantwoordt
// in plaats van telkens een serverless-functie te starten.
//
// - Browser: 30 seconden.
// - Netlify CDN: 5 minuten vers, daarna nog een uur lang de oude versie tonen terwijl op de achtergrond
//   ververst wordt (Netlify-CDN-Cache-Control). Dat is dezelfde vertraging als de cache in lib/catalog.js.
// - Het beheer vraagt met `?fresh=1`: die aanvraag wordt nooit gecachet en komt altijd bij de database uit.
const PUBLIC = {
  "Cache-Control": "public, max-age=30, stale-while-revalidate=300",
  "Netlify-CDN-Cache-Control": "public, max-age=300, stale-while-revalidate=3600, durable",
}
const FRESH = { "Cache-Control": "no-store" }

/** Headers voor een publieke GET: gecachet, of ongecachet met `?fresh=1`. */
export function catalogCacheHeaders(request) {
  try {
    return new URL(request.url).searchParams.has("fresh") ? FRESH : PUBLIC
  } catch {
    return FRESH
  }
}
