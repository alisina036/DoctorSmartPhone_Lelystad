//   node --test scripts/mondiparts-prijzen.test.js
// Alle producten en bedragen hieronder zijn verzonnen voorbeelden, geen inkoopdata.
const test = require("node:test")
const assert = require("node:assert")
const m = require("./mondiparts-prijzen")

const toestellen = ["iPhone 12", "iPhone 12 Pro", "iPhone 13", "Moto E20", "Moto E7 Plus", "Moto G9 Plus"]
  .map((name) => ({ name, id: name.toLowerCase().replace(/ /g, "-") }))
const namen = (titel) => m.koppelToestellen(titel, toestellen).gevonden.map((d) => d.name)

test("koppelt alleen het exacte model", () => {
  assert.deepStrictEqual(namen("iPhone 12 Pro LCD Display Soft OLED"), ["iPhone 12 Pro"])
  assert.deepStrictEqual(namen("iPhone 12 Pro LCD Display - Black"), ["iPhone 12 Pro"])
  assert.deepStrictEqual(namen("LCD Display iPhone 13 - Zwart"), ["iPhone 13"])
  assert.deepStrictEqual(namen("iPhone 12 Pro Max Battery"), [])
  assert.deepStrictEqual(namen("iPhone 13 Mini Battery"), [])
  assert.deepStrictEqual(namen("iPhone 12/12 Pro LCD Display"), ["iPhone 12", "iPhone 12 Pro"])
  assert.deepStrictEqual(namen("Moto E7 Plus/G9/G9+ - Simcard Tray"), ["Moto E7 Plus", "Moto G9 Plus"])
})

test("rondt omhoog af op een 9", () => {
  assert.deepStrictEqual([48.2, 59, 59.01, 190].map(m.rond9), [49, 59, 69, 199])
})

test("nieuwer toestel krijgt meer arbeid", () => {
  const prijs = (naam) => m.bereken(50, "Batterij vervangen", naam, 2026).verkoop
  assert.ok(prijs("iPhone 17") > prijs("iPhone 13"))
  assert.ok(prijs("iPhone 13") > prijs("iPhone 8"))
})

const product = (naam, inkoop, code) => ({ naam, inkoop, code, voorraad: true })
const { prijzen } = m.maakPrijzen([
  product("iPhone 12 LCD Display Service Pack", 120, "1"),
  product("iPhone 12 LCD Display Soft OLED", 70, "2"),
  product("iPhone 12 LCD Display Incell", 30, "3"),
  product("iPhone 12 Battery", 15, "4"),
], toestellen, 2026)

test("elke schermkwaliteit houdt een eigen prijs", () => {
  const scherm = prijzen.filter((p) => p.reparatie === "Scherm vervangen")
  assert.deepStrictEqual(scherm.map((p) => p.kwaliteit), ["Incell", "Soft OLED", "Service Pack"])
  assert.strictEqual(new Set(scherm.map((p) => p.verkoop)).size, 3)
})

test("bestaande prijzen blijven staan", () => {
  const reparaties = [
    { id: "s", deviceId: "iphone-12", name: "Scherm vervangen", price: 0, screenQualities: [{ name: "Origineel", price: 0, enabled: true }] },
    { id: "b", deviceId: "iphone-12", name: "Batterij vervangen", price: 80 },
  ]
  const plan = m.planWijzigingen(prijzen, reparaties)
  assert.deepStrictEqual(plan.map((u) => u.id), ["s"])
  assert.strictEqual(plan[0].set.screenQualities.filter((q) => q.enabled).length, 3)
  assert.strictEqual(plan[0].set.screenQualities.find((q) => q.name === "Origineel").enabled, false)
  assert.strictEqual(m.planWijzigingen(prijzen, reparaties, true).length, 2)
})

test("leest modellenrijen uit titels", () => {
  const modellen = (titel) => m.iphoneModellen(titel).map((x) => x.naam.replace("iPhone ", ""))
  const verwacht = {
    "iPhone 16 (Plus) - Flash Flex": ["16", "16 Plus"],
    "iPhone 16 Pro (Max) - Flash Flex": ["16 Pro", "16 Pro Max"],
    "iPhone 13 Pro/Max - Simcard Tray": ["13 Pro", "13 Pro Max"],
    "MP Batterij iPhone 17 P/M": ["17 Pro", "17 Pro Max"],
    "iPhone 16e/17e - LCD Display": ["16e", "17e"],
    "iPhone 6S / 6S Plus - Screw Set": ["6s", "6s Plus"],
    "iPhone 7G/8G - Charge Flex": ["7", "8"],
    "iPhone 8G/SE (2020/2022) - Sensor Flex": ["8", "SE (2020)", "SE (2022)"],
    "iPhone 5S / SE - Home Button Flex": ["5S", "SE (2016)"],
    "iPhone X/XR/XS/XS Max - Pentalobe": ["X", "XR", "XS", "XS Max"],
    "MP Batterij iPhone 16 - 3561mAh": ["16"],
    "iPhone 12 5G - Charge Flex": ["12"],
  }
  for (const [titel, lijst] of Object.entries(verwacht)) assert.deepStrictEqual(modellen(titel), lijst, titel)
})

test("leest de export met puntkomma's en komma-decimalen", () => {
  const csv = '\uFEFFartikelcode;naam;prijs_excl;prijs_incl;voorraad\r\n"1";"iPhone 12 - LCD Display Hard OLED";"12,34";"14,93";"Dit product is niet meer op voorraad"\r\n'
  assert.deepStrictEqual(m.leesProducten(csv).producten, [{ code: "1", naam: "iPhone 12 - LCD Display Hard OLED", inkoop: 12.34, voorraad: false }])
})

test("hulpstukken leveren geen scherm- of batterijprijs", () => {
  for (const naam of ["LCD Sticker", "LCD Metal Back Plate", "LCD Touch Connector", "Battery Connector", "Tag On Battery Flex Repair Cable"])
    assert.deepStrictEqual(m.onderdeel(`iPhone 12 - ${naam}`).reparaties, [], naam)
})

test("batterijmerken en voorraad bepalen de status", () => {
  const uit = m.maakPrijzen([
    { ...product("MP Batterij iPhone 12", 9, "a") },
    { ...product("Rvive Genuine Batterij - iPhone 12", 23, "b") },
    { ...product("iPhone 12 - LCD Display Hard OLED", 23, "c"), voorraad: false },
  ], toestellen, 2026).prijzen
  const status = (code) => uit.find((p) => p.code === code).status
  assert.deepStrictEqual([status("a"), status("b"), status("c")], ["ok", "alternatief", "niet op voorraad"])
})

test("aanvullen voegt kwaliteiten toe zonder de bestaande prijs te wijzigen", () => {
  const reparaties = [{ id: "s", deviceId: "iphone-12", name: "Scherm vervangen", price: 200, screenQualities: [] }]
  assert.deepStrictEqual(m.planWijzigingen(prijzen, reparaties), [])
  assert.deepStrictEqual(m.planWijzigingen(prijzen, reparaties, false, ["iPhone 13"]), [])
  const [{ set }] = m.planWijzigingen(prijzen, reparaties, false, ["iPhone 12"])
  assert.strictEqual(set.price, undefined)
  assert.deepStrictEqual(set.screenQualities[0], { name: "Origineel", price: 200, enabled: true })
  assert.strictEqual(set.screenQualities.length, 4)
})

test("vervangen ruilt alleen het scherm van het genoemde toestel", () => {
  const reparaties = [
    { id: "s", deviceId: "iphone-12", name: "Scherm vervangen", price: 100, screenQualities: [{ name: "Origineel", price: 100, enabled: true }] },
    { id: "b", deviceId: "iphone-12", name: "Batterij vervangen", price: 80 },
  ]
  const plan = m.planWijzigingen(prijzen, reparaties, false, [], ["iPhone 12"])
  assert.deepStrictEqual(plan.map((u) => u.id), ["s"])
  assert.deepStrictEqual(plan[0].set.screenQualities.map((q) => q.name), ["Incell", "Soft OLED", "Service Pack"])
  assert.strictEqual(plan[0].set.price, plan[0].set.screenQualities[0].price)
})
