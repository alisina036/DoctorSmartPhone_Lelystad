// Menu, reparatiekiezer en hero staan op dezelfde pagina: deel de verzoeken in plaats van ze dubbel te doen.
const requests = new Map()

export function fetchCatalog(url, ttl = 30_000) {
  const hit = requests.get(url)
  if (hit && Date.now() - hit.at < ttl) return hit.data
  const data = fetch(url).then((res) => {
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
    return res.json()
  })
  requests.set(url, { at: Date.now(), data })
  data.catch(() => requests.delete(url))
  return data
}

/**
 * Merken, toestellen, reparatiesoorten en hero-slides in één aanvraag ({ brands, devices, repairTypes, hero }).
 * Wordt in het geheugen bewaard zolang de bezoeker op de site blijft; de server en het CDN cachen hem ook.
 */
export const fetchBundle = () => fetchCatalog("/api/catalog", 5 * 60_000)
