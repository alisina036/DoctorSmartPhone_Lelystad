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

const product = (naam, inkoop, code, voorraad = true) => ({ naam, inkoop, code, voorraad })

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

test("schermen leveren nooit een prijs en worden nooit geschreven", () => {
  const { prijzen, overgeslagen } = m.maakPrijzen([
    product("iPhone 12 - LCD Display Soft OLED", 70, "1"),
    product("iPad Air - Touch Screen", 20, "2"),
  ], toestellen, 2026)
  assert.strictEqual(prijzen.length, 0)
  assert.strictEqual(overgeslagen.length, 2)
  const scherm = [{ id: "s", deviceId: "iphone-12", name: "Scherm vervangen", price: 0 }]
  const regel = { status: "ok", deviceId: "iphone-12", reparatie: "Scherm vervangen", verkoop: 99 }
  assert.deepStrictEqual(m.planWijzigingen([regel], scherm, true), [])
})

test("bestaande prijzen blijven staan", () => {
  const { prijzen } = m.maakPrijzen([product("iPhone 12 - Charge Flex", 10, "1")], toestellen, 2026)
  const reparaties = [{ id: "p", deviceId: "iphone-12", name: "Oplaadpoort vervangen", price: 80 }]
  assert.deepStrictEqual(m.planWijzigingen(prijzen, reparaties), [])
  assert.strictEqual(m.planWijzigingen(prijzen, reparaties, true).length, 1)
})

test("batterijmerken en voorraad bepalen de status", () => {
  const uit = m.maakPrijzen([
    product("MP Batterij iPhone 12", 9, "a"),
    product("Rvive Genuine Batterij - iPhone 12", 23, "b"),
    product("iPhone 12 - Charge Flex", 5, "c", false),
  ], toestellen, 2026).prijzen
  const status = (code) => uit.find((p) => p.code === code).status
  assert.deepStrictEqual([status("a"), status("b"), status("c")], ["ok", "alternatief", "niet op voorraad"])
})

const samsung = ["Galaxy A32", "Galaxy A42", "Galaxy S10", "Galaxy S10 Plus", "Galaxy S22", "Galaxy S22 Ultra", "Galaxy A8 Plus (2018)",
  "Galaxy A7 (2017)", "Galaxy A7 (2018)", "Galaxy Tab A 10.1 (2019)", "Galaxy A03", "Galaxy Z Fold5"].map((name, i) => ({ name, id: "s" + i }))
const gevonden = (titel) => m.koppelToestellen(titel, samsung).gevonden.map((d) => d.name.replace("Galaxy ", ""))

test("koppelt Samsung-modellen zonder te gokken", () => {
  const verwacht = {
    "Galaxy A32 5G/A42 - Loudspeaker Ringer": ["A32", "A42"],
    "Galaxy S10 G973/S10 Plus G975 - Back Camera": ["S10", "S10 Plus"],
    "Galaxy S22/S22+/S22 Ultra - Sim Tray": ["S22", "S22 Ultra"],
    "Galaxy A8 Plus A730 - Front Camera": ["A8 Plus (2018)"],
    "Galaxy A7 - Front Camera": [],
    "Galaxy A7 2018 A750 - Volume Flex": ["A7 (2018)"],
    "Galaxy A03 Core - Sim Tray": [],
    "Galaxy Tab A 2019 10.1 inch T510 - Charge Flex": ["Tab A 10.1 (2019)"],
    "Service Pack Batterij Galaxy Z Fold 5 ASSY-MAIN EB-BF946ABY GH82-31847A": ["Z Fold5"],
  }
  for (const [titel, lijst] of Object.entries(verwacht)) assert.deepStrictEqual(gevonden(titel), lijst, titel)
})

test("Service Pack telt alleen als de standaarduitvoering ontbreekt", () => {
  const uit = m.maakPrijzen([
    product("MP Batterij Galaxy S22", 10, "a"),
    product("Service Pack Batterij Galaxy S22 GH82-00000A", 20, "b"),
    product("Service Pack Batterij Galaxy A42 GH82-00000B", 20, "c"),
    product("Service Pack Batterij Galaxy Z Fold 5 ASSY-MAIN", 20, "d"),
  ], samsung, 2026).prijzen
  assert.deepStrictEqual(["a", "b", "c", "d"].map((c) => uit.find((p) => p.code === c).status), ["ok", "alternatief", "ok", "controleren"])
})
