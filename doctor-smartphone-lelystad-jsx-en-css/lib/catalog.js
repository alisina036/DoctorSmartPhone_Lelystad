import { unstable_cache } from "next/cache"
import connectDB from "@/lib/mongodb"
import { Brand } from "@/lib/models/Brand"
import { Device } from "@/lib/models/Device"
import { Repair } from "@/lib/models/Repair"
import { RepairType } from "@/lib/models/RepairType"
import { HeroCarousel } from "@/lib/models/HeroCarousel"

/**
 * Publieke catalogusgegevens, uit de cache van Next.js.
 * Elke wijziging via /admin maakt CATALOG_TAG ongeldig; `revalidate` vangt wijzigingen
 * die buiten de website om in de database gebeuren (bijv. een seed-script).
 */
export const CATALOG_TAG = "catalog"

const byOrderThenName = { order: 1, name: 1 }
const plain = (value) => JSON.parse(JSON.stringify(value))

function cached(key, query) {
  return unstable_cache(
    async (...args) => {
      await connectDB()
      return plain(await query(...args))
    },
    [CATALOG_TAG, key],
    { tags: [CATALOG_TAG], revalidate: 300 },
  )
}

export const getBrands = cached("brands", () =>
  Brand.find().select("-_id id name imageUrl order sectionId").sort(byOrderThenName).lean(),
)

export const getDevices = cached("devices", () =>
  Device.find().select("id name brandId type imageUrl order").sort(byOrderThenName).lean(),
)

export const getRepairTypes = cached("repair-types", () =>
  RepairType.find().select("-_id id name imageUrl order warrantyMonths warrantyText").sort(byOrderThenName).lean(),
)

export const getDeviceRepairs = cached("device-repairs", (deviceId) =>
  Repair.find({ deviceId }).select("-_id id deviceId name price order onRequest warrantyMonths qualities screenQualities").sort(byOrderThenName).lean(),
)

export const getRepairsForDevices = cached("brand-repairs", (deviceIds) =>
  Repair.find({ deviceId: { $in: deviceIds } }).select("-_id deviceId name price order onRequest warrantyMonths qualities screenQualities").lean(),
)

export const getHeroItems = cached("hero", () =>
  HeroCarousel.find({ isActive: true }).sort({ order: 1, createdAt: -1 }).lean(),
)

/**
 * Alles wat de website nodig heeft om te starten (menu, reparatiekiezer, hero) in één keer,
 * zodat de browser één aanvraag doet in plaats van vier of vijf.
 */
export async function getCatalogBundle() {
  const [brands, devices, repairTypes, hero] = await Promise.all([getBrands(), getDevices(), getRepairTypes(), getHeroItems()])
  // De _id van een toestel is alleen voor het beheer (voorraad) nodig; het publieke pakket laat hem weg.
  return { brands, devices: devices.map(({ _id, ...device }) => device), repairTypes, hero }
}
