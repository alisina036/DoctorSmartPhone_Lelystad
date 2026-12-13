// Menu en reparatiekiezer staan op dezelfde pagina: deel de verzoeken in plaats van ze dubbel te doen.
const requests = new Map()

export function fetchCatalog(url) {
  const hit = requests.get(url)
  if (hit && Date.now() - hit.at < 30_000) return hit.data
  const data = fetch(url).then((res) => {
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
    return res.json()
  })
  requests.set(url, { at: Date.now(), data })
  data.catch(() => requests.delete(url))
  return data
}
