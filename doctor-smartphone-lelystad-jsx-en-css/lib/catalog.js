import { unstable_cache } from "next/cache"
import connectDB from "@/lib/mongodb"
import { Brand } from "@/lib/models/Brand"
import { Device } from "@/lib/models/Device"
import { Repair } from "@/lib/models/Repair"
import { RepairType } from "@/lib/models/RepairType"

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
  Brand.find().select("id name imageUrl order sectionId").sort(byOrderThenName).lean(),
)

export const getDevices = cached("devices", () =>
  Device.find().select("id name brandId type imageUrl order").sort(byOrderThenName).lean(),
)

export const getRepairTypes = cached("repair-types", () =>
  RepairType.find().select("id name imageUrl order warrantyMonths warrantyText").sort(byOrderThenName).lean(),
)

export const getDeviceRepairs = cached("device-repairs", (deviceId) =>
  Repair.find({ deviceId }).select("id deviceId name price order screenQualities").sort(byOrderThenName).lean(),
)

export const getRepairsForDevices = cached("brand-repairs", (deviceIds) =>
  Repair.find({ deviceId: { $in: deviceIds } }).select("-_id deviceId name price order screenQualities").lean(),
)
