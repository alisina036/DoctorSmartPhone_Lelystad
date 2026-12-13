// Maakt de database-indexen aan (gelijk aan die in lib/models). Veilig om vaker te draaien.
const fs = require("fs")
const path = require("path")
const { MongoClient } = require("mongodb")
const env = require("dotenv").parse(fs.readFileSync(path.join(__dirname, "..", ".env.local")))

const indexes = {
  brands: [{ order: 1, name: 1 }, { sectionId: 1 }],
  devices: [{ brandId: 1, order: 1 }, { type: 1, brandId: 1 }, { order: 1, name: 1 }],
  repairs: [{ deviceId: 1, order: 1, name: 1 }, { name: 1 }],
  repairtypes: [{ order: 1, name: 1 }],
}

async function main() {
  const client = await MongoClient.connect(env.MONGODB_URI)
  const db = client.db()
  for (const [name, keys] of Object.entries(indexes)) {
    for (const key of keys) await db.collection(name).createIndex(key)
    console.log(name, (await db.collection(name).indexes()).map((i) => i.name).join(", "))
  }
  // Overbodig: het samengestelde index begint al met deviceId.
  const repairs = db.collection("repairs")
  if ((await repairs.indexes()).some((i) => i.name === "deviceId_1")) await repairs.dropIndex("deviceId_1")
  await client.close()
}
main().catch((error) => {
  console.log(error.message)
  process.exit(1)
})
