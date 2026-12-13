import { getBrands, getDevices, getRepairTypes, getRepairsForDevices } from "@/lib/catalog"
import { hasDatabase } from "@/lib/database"
import { mockBrands, mockDevices, mockRepairs, mockRepairTypes } from "@/lib/mock-data"

const collator = new Intl.Collator("nl", { sensitivity: "base", numeric: true })
const byOrderThenName = (a, b) => (a.order ?? 0) - (b.order ?? 0) || collator.compare(a.name, b.name)

const isScreenRepair = (name) => name === "Beeldscherm en glas" || name === "Scherm vervangen"

// Eén regel per reparatie; het scherm krijgt een regel per ingeschakelde kwaliteit.
function priceRows(repairs) {
  return repairs.flatMap((repair) => {
    const qualities = isScreenRepair(repair.name) ? (repair.screenQualities || []).filter((q) => q.enabled) : []
    if (qualities.length === 0) return [{ name: repair.name, price: Number(repair.price || 0) }]
    return qualities.map((q) => ({ name: `${repair.name} – ${q.name}`, price: Number(q.price || 0) }))
  })
}

// Zonder gekozen type toont een merk met telefoons én tablets alleen de telefoons.
function pickType(devices, type) {
  const wanted = type || (devices.some((d) => d.type === "phone") ? "phone" : undefined)
  return wanted ? devices.filter((d) => d.type === wanted) : devices
}

/** Merk met alle toestellen en prijsregels, of null als het merk niet bestaat. */
export async function getBrandCatalog(brandId, type) {
  let brand, devices, repairs, repairTypes

  if (hasDatabase()) {
    const [brands, allDevices, types] = await Promise.all([getBrands(), getDevices(), getRepairTypes()])
    brand = brands.find((b) => b.id === brandId)
    if (!brand) return null
    devices = pickType(allDevices.filter((d) => d.brandId === brandId), type)
    repairs = await getRepairsForDevices(devices.map((d) => d.id))
    repairTypes = types
  } else {
    brand = mockBrands.find((b) => b.id === brandId)
    if (!brand) return null
    devices = pickType(mockDevices.filter((d) => d.brandId === brandId), type)
    repairs = mockRepairs
    repairTypes = mockRepairTypes
  }

  // De volgorde wordt in het admin-paneel beheerd op de reparatiesoorten (tab Reparaties).
  const typeOrder = new Map(repairTypes.map((t) => [t.name, t.order ?? 0]))
  const byTypeOrder = (a, b) => (typeOrder.get(a.name) ?? 999) - (typeOrder.get(b.name) ?? 999) || byOrderThenName(a, b)

  const repairsByDevice = new Map()
  for (const repair of repairs) {
    if (!repairsByDevice.has(repair.deviceId)) repairsByDevice.set(repair.deviceId, [])
    repairsByDevice.get(repair.deviceId).push(repair)
  }

  return {
    brand: { id: brand.id, name: brand.name },
    devices: [...devices].sort(byOrderThenName).map((device) => ({
      id: device.id,
      name: device.name,
      rows: priceRows((repairsByDevice.get(device.id) || []).sort(byTypeOrder)),
    })),
  }
}
