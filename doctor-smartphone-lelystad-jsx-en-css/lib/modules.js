import connectDB from "@/lib/mongodb"
import { hasDatabase } from "@/lib/database"
import { ModuleSettings } from "@/lib/models/ModuleSettings"
import { defaultFlags, normalizeFlags } from "@/lib/module-registry"

// Opslag en cache van de module-schakelaars. De cache hangt aan globalThis, zodat de proxy, de routes en de pagina's
// in hetzelfde serverproces één kopie delen: niet-gerelateerde pagina's kosten niets, en een wijziging werkt direct
// door (saveModuleFlags ververst de cache). Een tweede serverproces ziet een wijziging na maximaal TTL_MS.
const TTL_MS = 15_000
const RETRY_MS = 3_000
const state = (globalThis.__moduleFlagsCache ||= { flags: null, at: 0, pending: null })

export function clearModuleCache() {
  state.flags = null
  state.at = 0
  state.pending = null
}

async function loadFromDatabase() {
  if (!hasDatabase()) return defaultFlags()
  await connectDB()
  const doc = await ModuleSettings.findById("modules").lean()
  return normalizeFlags(doc?.flags)
}

/** De huidige vlaggen. Bij een databasefout blijft de laatste bekende stand gelden (of alles aan): nooit een crash. */
export async function getModuleFlags() {
  const now = Date.now()
  if (state.flags && now - state.at < TTL_MS) return state.flags
  if (state.pending) return state.pending
  state.pending = loadFromDatabase()
    .then((flags) => {
      state.flags = flags
      state.at = Date.now()
      return flags
    })
    .catch((error) => {
      console.error("Module-instellingen laden mislukt:", error?.message)
      state.flags = state.flags || defaultFlags()
      state.at = Date.now() - TTL_MS + RETRY_MS // snel opnieuw proberen
      return state.flags
    })
    .finally(() => {
      state.pending = null
    })
  return state.pending
}

export async function isModuleEnabled(key) {
  return (await getModuleFlags())[key] !== false
}

export async function getModuleSettingsMeta() {
  if (!hasDatabase()) return { updatedAt: null, updatedBy: "" }
  await connectDB()
  const doc = await ModuleSettings.findById("modules").select("updatedAt updatedBy").lean()
  return { updatedAt: doc?.updatedAt ? new Date(doc.updatedAt).toISOString() : null, updatedBy: doc?.updatedBy || "" }
}

export async function saveModuleFlags(input, updatedBy = "") {
  if (!hasDatabase()) throw new Error("Geen database gekoppeld: wijzigingen kunnen niet worden opgeslagen.")
  const flags = normalizeFlags(input)
  await connectDB()
  await ModuleSettings.findOneAndUpdate({ _id: "modules" }, { $set: { flags, updatedBy } }, { upsert: true, new: true })
  state.flags = flags // direct doorwerken in dit proces
  state.at = Date.now()
  return flags
}
