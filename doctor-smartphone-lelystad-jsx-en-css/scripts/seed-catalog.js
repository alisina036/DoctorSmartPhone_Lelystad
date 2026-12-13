// Vult MongoDB aan met de catalogus uit catalog-data.js. Bestaande toestellen en prijzen blijven ongemoeid.
//   node scripts/seed-catalog.js            proefdraai, schrijft niets
//   node scripts/seed-catalog.js --write    voegt ontbrekende merken, toestellen en reparaties toe
const fs = require("fs")
const path = require("path")
const { MongoClient } = require("mongodb")
const root = path.join(__dirname, "..")
const env = require("dotenv").parse(fs.readFileSync(path.join(root, ".env.local")))
const catalog = require("./catalog-data")

const write = process.argv.includes("--write")
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-")
const cleanSlug = (s) => slug(s.replace(/\+/g, " plus ")).replace(/^-|-$/g, "")
// Herkent o.a. "Samsung S25 Ultra" en "Galaxy S25 Ultra" als hetzelfde toestel.
const key = (name) => name.toLowerCase().replace(/\+/g, "plus").replace(/\b(apple|samsung|galaxy|google)\b/g, "").replace(/[^a-z0-9]/g, "")
const isScreenRepair = (name) => name === "Beeldscherm en glas" || name === "Scherm vervangen"

// Foto-adres volgens het vaste patroon .../bigpic/<merk>-<model>.jpg. Het script vraagt niets op bij de bron:
// klopt een adres niet (404 of geblokkeerd), dan toont DeviceImage op de website de placeholder.
const IMAGE_BASE = "https://fdn2.gsmarena.com/vv/bigpic/"
function patternImage(brand, model) {
  let name = cleanSlug(model).replace(/^(apple|samsung|google|oneplus|xiaomi|oppo|huawei|sony|motorola|nokia|lg)-/, "")
  // "iPad (10e generatie) (2022)" heet bij de bron apple-ipad-10-2022.
  if (brand.image === "apple") name = name.replace(/-(\d+)e-generatie-(\d{4})$/, "-$1-$2")
  // HMD-toestellen staan bij de bron onder "hmd-", niet onder "nokia-".
  return `${IMAGE_BASE}${name.startsWith("hmd-") ? name : `${brand.image}-${name}`}.jpg`
}

// Pagina om de afgeleide adressen zelf na te lopen; wat niet laadt komt bovenaan in de lijst.
function writeImageCheck(file, devices) {
  const rows = devices.map((d) => [d.name, d.imageUrl])
  fs.writeFileSync(file, `<!doctype html><meta charset="utf-8"><title>Foto-controle</title>
<style>body{font:14px sans-serif;margin:16px}#ok{display:flex;flex-wrap:wrap;gap:8px}figure{margin:0;width:130px;text-align:center}img{height:120px;max-width:100%;object-fit:contain}</style>
<h1>Afgeleide foto-adressen (${rows.length})</h1><p id="status"></p>
<h2>Laadt niet</h2><ol id="bad"></ol><h2>Laadt wel: controleer of het het juiste toestel is</h2><div id="ok"></div>
<script>const rows=${JSON.stringify(rows)};let done=0,bad=0
const tick=()=>status.textContent=done+" van "+rows.length+" gecontroleerd, "+bad+" laden niet"
let next=0;function load(){if(next>=rows.length)return;const [name,url]=rows[next++],img=new Image();img.referrerPolicy="no-referrer"
img.onload=()=>{const f=document.createElement("figure"),c=document.createElement("figcaption");c.textContent=name;f.append(img,c);ok.append(f);done++;tick();setTimeout(load,200)}
img.onerror=()=>{const li=document.createElement("li");li.textContent=name+" — "+url;document.getElementById("bad").append(li);done++;bad++;tick();setTimeout(load,200)}
img.src=url}load();load()</script>`)
  console.log(`controlepagina geschreven: ${file}`)
}

async function main() {
  const client = await MongoClient.connect(env.MONGODB_URI)
  const db = client.db()
  const existing = {}
  for (const c of ["brands", "devices", "repairs", "repairtypes"]) existing[c] = await db.collection(c).find().toArray()
  const types = existing.repairtypes.sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  if (!types.length) throw new Error("Geen reparatiesoorten in de database.")

  const now = new Date()
  const ids = new Set(existing.devices.map((d) => d.id))
  const newDevices = []
  const orderUpdates = []
  const allDevices = []
  const typeCounter = { phone: 0, tablet: 0 }
  // Een bestaand merk houdt zijn eigen id, ook als die afwijkt ("samsung A Serie" = "samsung-a-serie").
  const brandIds = new Map(catalog.map((b) => [b.id, existing.brands.find((e) => slug(e.id) === b.id)?.id ?? b.id]))
  for (const brand of catalog) {
    const brandId = brandIds.get(brand.id)
    const own = existing.devices.filter((d) => d.brandId === brandId)
    const byKey = new Map(own.map((d) => [key(d.name), d]))
    const listed = new Set()
    let order = 0
    const entries = [
      ...brand.models.map((name) => [name, brand.type]),
      ...(brand.tablets ?? []).map((name) => [name, "tablet"]),
    ]
    for (const [name, type] of entries) {
      const k = key(name)
      if (listed.has(k)) throw new Error(`Dubbel in catalogus: ${name}`)
      listed.add(k)
      const current = byKey.get(k)
      const sort = { order: order++, typeOrder: typeCounter[type]++ }
      if (current) {
        orderUpdates.push({ updateOne: { filter: { _id: current._id }, update: { $set: sort } } })
        allDevices.push(current)
      } else {
        const id = cleanSlug(name)
        if (ids.has(id)) throw new Error(`Dubbele slug: ${id}`)
        ids.add(id)
        newDevices.push({ id, name, brand, brandId, type, ...sort, createdAt: now, updatedAt: now, __v: 0 })
      }
    }
    // Zelf toegevoegde modellen die niet in de catalogus staan komen achteraan.
    for (const d of own.filter((d) => !listed.has(key(d.name)))) {
      console.log("niet in catalogus, blijft staan:", d.name)
      orderUpdates.push({ updateOne: { filter: { _id: d._id }, update: { $set: { order: order++ } } } })
      allDevices.push(d)
    }
  }

  // Bekende adressen uit catalog-images.json gaan voor; de rest volgt het patroon.
  const guessed = []
  for (const d of newDevices) {
    d.imageUrl = catalog.images[d.name]
    if (!d.imageUrl) {
      d.imageUrl = patternImage(d.brand, d.name)
      guessed.push(d)
    }
  }
  console.log(`nieuwe toestellen: ${newDevices.length}, met foto-URL: ${newDevices.filter((d) => d.imageUrl).length}`)
  console.log(`  bekend adres: ${newDevices.length - guessed.length}, afgeleid uit de naam (niet gecontroleerd): ${guessed.length}`)
  const kept = existing.devices.filter((d) => d.imageUrl).length
  console.log(`bestaande toestellen: ${existing.devices.length}, met foto-URL: ${kept} (worden niet gewijzigd)`)

  console.log("\nper merk (totaal / nieuw / waarvan tablet):")
  for (const brand of catalog) {
    const id = brandIds.get(brand.id)
    const added = newDevices.filter((d) => d.brandId === id)
    const all = [...existing.devices.filter((d) => d.brandId === id), ...added]
    console.log(`  ${brand.name}: ${all.length} / ${added.length} / ${all.filter((d) => d.type === "tablet").length}`)
  }
  console.log(`toestellen totaal na vullen: ${existing.devices.length + newDevices.length}, merken: ${new Set([...existing.brands.map((b) => b.id), ...brandIds.values()]).size}`)

  const report = process.argv.find((a) => a.startsWith("--foto-controle="))
  if (report) writeImageCheck(report.slice("--foto-controle=".length), guessed)

  const docs = newDevices.map(({ brand, ...d }) => d)
  const have = new Set(existing.repairs.map((r) => `${r.deviceId}|${r.name}`))
  const newRepairs = [...allDevices, ...docs].flatMap((d) =>
    types.filter((t) => !have.has(`${d.id}|${t.name}`)).map((t) => ({
      id: `${d.id}-${slug(t.name)}`, deviceId: d.id, name: t.name, price: 0, order: t.order ?? 0,
      screenQualities: isScreenRepair(t.name) ? [{ name: "Origineel", price: 0, enabled: true }] : [],
      createdAt: now, updatedAt: now, __v: 0,
    })),
  )
  const newBrands = catalog
    .filter((b) => !existing.brands.some((e) => e.id === brandIds.get(b.id)))
    .map((b) => ({ id: b.id, name: b.name, imageUrl: b.logo, sectionId: b.section, createdAt: now, updatedAt: now, __v: 0 }))
  console.log(`nieuw: ${newBrands.length} merken, ${docs.length} toestellen, ${newRepairs.length} reparatieregels`)

  if (write) {
    fs.mkdirSync(path.join(root, "backups"), { recursive: true })
    fs.writeFileSync(path.join(root, "backups", `catalogus-${now.toISOString().replace(/[:.]/g, "-")}.json`), JSON.stringify(existing))
    if (newBrands.length) await db.collection("brands").insertMany(newBrands)
    // Volgorde van het merkenmenu gelijk aan die van de catalogus.
    await db.collection("brands").bulkWrite(catalog.map((b, i) => ({ updateOne: { filter: { id: brandIds.get(b.id) }, update: { $set: { order: i } } } })))
    if (docs.length) await db.collection("devices").insertMany(docs)
    if (orderUpdates.length) await db.collection("devices").bulkWrite(orderUpdates)
    if (newRepairs.length) await db.collection("repairs").insertMany(newRepairs)
    await db.collection("repairs").createIndex({ deviceId: 1, order: 1, name: 1 })
    console.log("geschreven")
  } else console.log("proefdraai: niets geschreven")
  await client.close()
}
main().catch((error) => {
  console.log(error.message)
  process.exit(1)
})
