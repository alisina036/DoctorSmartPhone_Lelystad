"use client"

import { useEffect, useState } from "react"

// Eén aanvraag per pagina (en een korte tussenopslag), gedeeld door de navigatie en het belletje.
const KEY = "admin-modules-v1"
const TTL_MS = 20_000
let memory = null
let inflight = null

export function clearModulesCache() {
  memory = null
  try {
    sessionStorage.removeItem(KEY)
  } catch {}
}

function stored() {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) || "null")
    return v && Date.now() - v.at < TTL_MS ? v.data : null
  } catch {
    return null
  }
}

function fetchModules() {
  if (memory && Date.now() - memory.at < TTL_MS) return Promise.resolve(memory.data)
  const cached = stored()
  if (cached) {
    memory = { at: Date.now(), data: cached }
    return Promise.resolve(cached)
  }
  inflight ||= fetch("/api/admin/modules", { cache: "no-store" })
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null)
    .then((data) => {
      const result = data || { modules: {}, super: false } // bij een fout blijft alles zichtbaar
      if (data) {
        memory = { at: Date.now(), data }
        try {
          sessionStorage.setItem(KEY, JSON.stringify({ at: Date.now(), data }))
        } catch {}
      }
      return result
    })
    .finally(() => {
      inflight = null
    })
  return inflight
}

/** { ready, modules, isSuper, enabled(key) }. Tot `ready` staat alles als aan; poll pas als ready. */
export function useModules() {
  const [data, setData] = useState(null)
  useEffect(() => {
    let live = true
    fetchModules().then((d) => live && setData(d))
    return () => {
      live = false
    }
  }, [])
  return {
    ready: data !== null,
    modules: data?.modules || {},
    isSuper: Boolean(data?.super),
    enabled: (key) => data?.modules?.[key] !== false,
  }
}
