// Berekent verkoopprijzen uit een MondiParts-export. Leest de export met kolommen
// artikelcode;naam;prijs_excl;...;voorraad en de oude ruwe export (bron_url,tekst).
//   node scripts/mondiparts-prijzen.js [csv]                 voorbeeld in tmp-data/, schrijft niets in de database
//   node scripts/mondiparts-prijzen.js [csv] --write         vult alleen reparaties die nu nog op 0 staan
//   ... --write --overschrijf                                vervangt ook bestaande prijzen
//   ... --vul-aan="iPhone 17,iPhone 17 Pro"                  voegt bij deze toestellen ontbrekende
//                                                            schermkwaliteiten toe; bestaande prijzen blijven
//   ... --vervang-scherm="iPhone 17,iPhone 17 Pro"           vervangt alleen bij deze toestellen de schermprijs
//                                                            en alle schermkwaliteiten door de berekende
// Inkoopdata en rapporten blijven in tmp-data/ (staat in .gitignore).
const fs = require("fs")
const path = require("path")
const regels = require("./mondiparts-prijsregels")

const root = path.join(__dirname, "..")
const SCHERM = "Scherm vervangen"
const SCHERM_NAMEN = [SCHERM, "Beeldscherm en glas"]

function parseCsv(text, scheiding = ",") {
  const rows = []
  let row = [], cell = "", quoted = false
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (c === '"') quoted = false
      else cell += c
    } else if (c === '"') quoted = true
    else if (c === scheiding) { row.push(cell); cell = "" }
    else if (c === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = "" }
    else cell += c
  }
  if (cell || row.length) rows.push([...row, cell])
  return rows
}

const bedrag = (s) => Number(s.replace(/\./g, "").replace(",", "."))

/** Unieke producten (op artikelcode). Regels zonder artikelcode zijn herhalingen van de prijs. */
function leesProducten(csv) {
  const tekstCsv = csv.replace(/^\uFEFF/, "")
  const producten = new Map()
  const kop = tekstCsv.slice(0, tekstCsv.indexOf("\n")).replace(/["\r]/g, "").split(";")
  if (kop.includes("artikelcode") && kop.includes("prijs_excl")) {
    const rijen = parseCsv(tekstCsv, ";").slice(1).filter((r) => r.length >= kop.length)
    for (const r of rijen) {
      const rij = Object.fromEntries(kop.map((k, i) => [k, r[i]]))
      const inkoop = bedrag(rij.prijs_excl)
      if (!rij.artikelcode || !(inkoop > 0)) continue
      producten.set(rij.artikelcode, { code: rij.artikelcode, naam: rij.naam.trim(), inkoop, voorraad: /^op voorraad$/i.test(rij.voorraad.trim()) })
    }
    return { producten: [...producten.values()], regelsMetProduct: rijen.length }
  }
  const patroon = /^(.*?)\s*Artikelcode:\s*(\S+?)\s*Verpakking.*?€\s*([\d.]+,\d\d)\s*€\s*[\d.]+,\d\d\s*Incl/
  let regelsMetProduct = 0
  for (const [, tekst = ""] of parseCsv(tekstCsv).slice(1)) {
    const m = tekst.match(patroon)
    if (!m) continue
    regelsMetProduct++
    const naam = m[1].replace(/\s*(Op voorraad|Niet op voorraad|Dit product is niet meer op voorraad|Uitverkocht)\s*/gi, " ").trim()
    producten.set(m[2], { code: m[2], naam, inkoop: bedrag(m[3]), voorraad: !/niet (meer )?op voorraad|uitverkocht/i.test(m[1]) })
  }
  return { producten: [...producten.values()], regelsMetProduct }
}

const ACCU = "Batterij vervangen"
const NAKIJKEN = "onderdeel dekt mogelijk niet de hele reparatie"
const AAN_UIT = "Uit / Aan knop vervangen"
const VOLUME = "Volume knoppen vervangen"

// Volgorde telt: de eerste passende regel wint. Een lege lijst betekent: geen reparatieprijs.
const ONDERDELEN = [
  [/sticker|screw|schroe[fv]|pentalobe/i, [], "hulpmateriaal (sticker of schroeven)"],
  [/connector|metal (back )?(plate|parts)|middle plate|\bic\b|diode|extend flex|test flex|speaker flex cable|antenna cover|flex cover|main ?flex|lcd flex/i, [], "los hulpstuk, geen volledige reparatie"],
  [/tag.?on/i, [], "batterij-flexkabel, geen batterij"],
  [/back housing/i, ["achterkant / behuizing vervangen"]],
  [/battery cover|back (glass|cover)/i, ["Achterkant glas vervangen"]],
  [/lcd.*display|refurb display|\boled\b|incell/i, [SCHERM]],
  [/batterij|battery|\d{4} ?mah/i, [ACCU]],
  [/charg(e|ing) (flex|port|board)/i, ["Oplaadpoort vervangen"]],
  [/antenna cable/i, ["GSM / Data signaal reparatie"], NAKIJKEN],
  [/nfc.*(flash|volume)|flash.*(nfc|wifi)|wifi.*flash/i, [], "combinatiekabel, niet eenduidig"],
  [/nfc/i, ["NFC sensor"], NAKIJKEN],
  [/flash flex/i, ["Flitser vervangen"]],
  [/camera lens|camera glas/i, ["Cameralens vervangen"]],
  [/back camera|rear camera/i, ["Achter camera vervangen"]],
  [/front camera/i, ["Voor camera vervangen"]],
  [/home button/i, ["home knop vervangen"]],
  [/(speaker|earspeaker).*sensor|sensor.*speaker/i, [], "sensorkabel bij de oorspeaker, niet de speaker zelf"],
  [/ear ?(speaker|piece)/i, ["Oorspeaker vervangen"]],
  [/loud ?speaker/i, ["Luidspreker vervangen"]],
  [/fingerprint/i, ["vingerafdruk sensor vervangen"]],
  [/power.*volume.*flex/i, [AAN_UIT, VOLUME]],
  [/volume.*flex/i, [VOLUME]],
  [/power flex/i, [AAN_UIT]],
  [/buttons?\b/i, [], "alleen het knopje; de knopreparatie rekent met de flexkabel"],
  [/sim ?card tray|sim tray/i, ["Simkaarthouder"]],
  [/sim ?card reader/i, ["Simkaart / SD-Kaart lezer reparatie"]],
  [/wifi/i, ["Wifi signaal reparatie"], NAKIJKEN],
  [/bluetooth/i, ["Bluetooth signaal reparatie"], NAKIJKEN],
  [/gps/i, ["GPS signaal"], NAKIJKEN],
  [/sensor/i, ["Andere sensoren reparatie"], NAKIJKEN],
  [/microphone flex/i, ["Microfoon vervangen"]],
  [/vibrat?[a-z]* motor/i, [], "trilmotor: geen eigen reparatiesoort"],
]

function onderdeel(naam) {
  if (/^\d+x /i.test(naam)) return { reparaties: [], opmerking: "verpakking van meerdere stuks" }
  // "Charge Flex, Microphone, Audio Jack" is een laadpoort, ook al staat er nog meer bij.
  const hit = ONDERDELEN.find(([p]) => p.test(naam))
  return hit ? { reparaties: hit[1], opmerking: hit[2] } : { reparaties: [], opmerking: "onderdeel niet herkend" }
}

function schermKwaliteit(naam) {
  if (/service ?pack/i.test(naam)) return "Service Pack"
  if (/pulled/i.test(naam)) return "Gebruikt origineel (Pulled)"
  if (/refurb/i.test(naam)) return "Refurbished"
  if (/soft ?oled/i.test(naam)) return /\bird\b|no ?message/i.test(naam) ? "Soft OLED zonder melding" : "Soft OLED"
  if (/hard ?oled/i.test(naam)) return "Hard OLED"
  if (/new incell/i.test(naam)) return "Incell Premium"
  if (/incell/i.test(naam)) return "Incell"
  if (/compatible|copy|kopie|budget|aftermarket|\btft\b/i.test(naam)) return "Budget (compatibel)"
  if (/origin|\boem\b|\borg\b/i.test(naam)) return "Origineel"
  return null
}

/** Alleen de standaard MondiParts-batterij levert de hoofdprijs; andere merken zijn een alternatief. */
const batterijAlternatief = (naam) => naam.match(/^(MP Decode|MP New Tech|Rvive Genuine)/i)?.[1] || ""

const sleutel = (naam) =>
  naam.toLowerCase().replace(/\+/g, " plus ").replace(/\b(apple|samsung|galaxy|google|motorola|moto)\b/g, " ").replace(/[^a-z0-9]+/g, " ").trim()

// Staat een van deze woorden direct achter de gevonden naam, dan gaat het om een ander model.
const VARIANT = /^(pro|max|plus|mini|lite|ultra|neo|play|power|fusion|fe|air|e|s|i|5g|4g)\b/

const VARIANTEN = { pro: "Pro", "pro max": "Pro Max", "p max": "Pro Max", p: "Pro", m: "Pro Max", max: "Pro Max", plus: "Plus", mini: "Mini", air: "Air" }

/**
 * Leest de modellenrij na "iPhone", zoals "12/12 Pro", "8G/SE (2020/2022)" of "16 Pro (Max)".
 * Geeft [{ naam, twijfel }] terug.
 */
function iphoneModellen(productNaam) {
  const start = productNaam.search(/iphone/i)
  if (start < 0) return []
  let rest = productNaam.slice(start).toLowerCase()
  const modellen = []
  let nummer = null, variant = ""
  const eet = (patroon) => {
    const m = rest.match(patroon)
    if (m) rest = rest.slice(m[0].length)
    return m
  }
  const voeg = (naam, twijfel) => { if (!modellen.some((x) => x.naam === naam)) modellen.push({ naam, twijfel }) }
  const metVariant = (v) => voeg(`iPhone ${nummer}${v ? ` ${v}` : ""}`)

  for (;;) {
    eet(/^\s*(iphone\s*)?/)
    let m
    if ((m = eet(/^se\b\s*(\(?\s*(20\d\d(\s*\/\s*20\d\d)?)\s*\)?)?/))) {
      const jaren = m[2]?.match(/20\d\d/g)
      // 2023 bestaat niet als SE-model; leveranciers bedoelen daarmee de 2022-versie.
      if (jaren) for (const j of jaren.filter((j) => j !== "2023")) voeg(`iPhone SE (${j})`)
      else if (/^5s/i.test(nummer || "")) voeg("iPhone SE (2016)")
      else if (nummer === "8") voeg("iPhone SE (2020)", "SE-jaartal niet vermeld")
      else voeg("iPhone SE", "SE-jaartal niet vermeld")
    } else if ((m = eet(/^(xs|xr|x)(?![a-z0-9])/))) {
      nummer = m[1].toUpperCase()
      variant = eet(/^\s*max\b/) ? "Max" : ""
      metVariant(variant)
    } else if ((m = eet(/^(\d{1,2})(g|s|c|e)?(?!(?!se|pro)[a-z0-9])/))) {
      const letter = m[2] === "g" ? "" : m[2] || ""
      nummer = m[1] + (m[1] === "5" ? letter.toUpperCase() : letter)
      const v = eet(/^\s*(pro\s*\(\s*max\s*\)|pro\s*max|pro|p\s*max|plus|mini|air|p(?=\s*\/)|\(\s*plus\s*\))(?![a-z])/)?.[1]
      if (v && /\(\s*max/.test(v)) { variant = "Pro Max"; metVariant("Pro"); metVariant(variant) }
      else if (v && v.startsWith("(")) { variant = "Plus"; metVariant(""); metVariant(variant) }
      else { variant = v ? VARIANTEN[v.replace(/\s+/g, " ")] : ""; metVariant(variant) }
    } else if (nummer && (m = eet(/^(pro\s*max|p\s*max|pro|plus|mini|max|p|m)(?![a-z])/))) {
      // "13 Pro/Max" of "17 P/M": alleen de uitvoering, het nummer komt van ervoor.
      variant = VARIANTEN[m[1].replace(/\s+/g, " ")]
      metVariant(variant)
    } else break
    eet(/^\s*\)/)
    // Een schuine streep gaat verder met het volgende model; "8G SE" mag ook zonder.
    if (!eet(/^\s*\//) && !/^\s*se\b/.test(rest)) break
  }
  return modellen
}

/** Zoekt de toestellen in een productnaam. Alleen exacte modelnamen; twijfel levert geen koppeling op. */
function koppelToestellen(productNaam, toestellen) {
  const index = new Map(toestellen.map((d) => [sleutel(d.name), d]))
  const modellen = iphoneModellen(productNaam)
  if (modellen.length) {
    const gevonden = [], gemist = [], twijfel = {}
    for (const model of modellen) {
      const d = index.get(sleutel(model.naam))
      if (!d) { gemist.push(model.naam === "iPhone SE" ? "iPhone SE (jaartal niet vermeld)" : model.naam); continue }
      gevonden.push(d)
      if (model.twijfel) twijfel[d.id] = model.twijfel
    }
    return { gevonden, gemist, twijfel }
  }
  const streep = productNaam.match(/^(.*?)\s*(?:-\s| -)/)
  let gevonden = [], gemist = []
  // Alleen een modellenlijst als er vóór het streepje echt een model (of een rij met schuine strepen) staat.
  const delen = streep?.[1].split("/")
  if (delen && (delen.length > 1 || index.has(sleutel(delen[0])))) {
    // "Moto E7 Plus/G9/G9+ - Simcard Tray": links van het streepje staan alleen modelnamen.
    for (const deel of delen) {
      const d = index.get(sleutel(deel))
      if (d) gevonden.push(d)
      else gemist.push(deel.trim())
    }
  } else {
    // Anders: de langste bekende modelnaam die in de titel voorkomt.
    const titel = ` ${sleutel(productNaam)} `
    // Namen zonder cijfer ("Edge", "One", "Z") tellen alleen als de volledige toestelnaam er staat.
    const kandidaten = [...index.keys()]
      .filter((k) => k && titel.includes(` ${k} `) && (/\d/.test(k) || productNaam.toLowerCase().includes(index.get(k).name.toLowerCase()))).sort((a, b) => b.length - a.length)
    const k = kandidaten[0]
    const rest = k ? titel.slice(titel.indexOf(` ${k} `) + k.length + 2) : ""
    // Meerdere modellen met een schuine streep zonder scheidingsteken zijn niet betrouwbaar te splitsen.
    if (k && !VARIANT.test(rest) && !productNaam.includes("/")) gevonden.push(index.get(k))
    else gemist.push(productNaam)
  }
  return { gevonden, gemist, twijfel: {} }
}

const rond9 = (x) => Math.ceil((Math.round(x * 100) / 100 + 1) / 10) * 10 - 1
const centen = (x) => Math.round(x * 100) / 100

function bereken(inkoop, reparatie, toestelNaam, huidigJaar = new Date().getFullYear()) {
  const regel = regels.jaren.find(([p]) => p.test(toestelNaam))
  const jaar = regel ? (typeof regel[1] === "function" ? regel[1](toestelNaam) : regel[1]) : null
  const klasse = jaar ? regels.leeftijd.find((l) => huidigJaar - jaar <= l.tot).naam : regels.onbekendeLeeftijd
  const btw = centen(inkoop * regels.btw)
  const arbeid = regels.arbeid[regels.soort[reparatie] || "normaal"][klasse]
  const marge = centen(inkoop * regels.marge.find((m) => inkoop <= m.tot).procent)
  const berekend = centen(inkoop + btw + arbeid + marge)
  return { jaar, klasse, btw, arbeid, marge, berekend, verkoop: rond9(berekend) }
}

/** Eén prijsregel per toestel, reparatie en kwaliteit, plus alles wat niet gekoppeld kon worden. */
function maakPrijzen(producten, toestellen, huidigJaar) {
  const groepen = new Map()
  const overgeslagen = []
  for (const p of producten) {
    const { reparaties, opmerking } = onderdeel(p.naam)
    if (!reparaties.length) { overgeslagen.push({ ...p, reden: opmerking }); continue }
    const { gevonden, gemist, twijfel } = koppelToestellen(p.naam, toestellen)
    if (gemist.length || !gevonden.length) overgeslagen.push({ ...p, reden: `toestel niet in database: ${gemist.join(", ") || "model niet herkend"}` })
    for (const toestel of gevonden) {
      for (const reparatie of reparaties) {
        const scherm = reparatie === SCHERM
        const alternatief = reparatie === ACCU ? batterijAlternatief(p.naam) : ""
        const kwaliteit = scherm ? schermKwaliteit(p.naam) || "Onbekend" : alternatief
        const k = `${toestel.id}|${reparatie}|${kwaliteit}`
        if (!groepen.has(k)) groepen.set(k, { toestel, reparatie, kwaliteit, alternatief, opties: [] })
        groepen.get(k).opties.push({ ...p, notities: [opmerking, twijfel[toestel.id]].filter(Boolean) })
      }
    }
  }

  const prijzen = [...groepen.values()].map(({ toestel, reparatie, kwaliteit, alternatief, opties }) => {
    // Vaste keuze bij meerdere varianten: eerst wat op voorraad is, daarvan de duurste,
    // zodat geen kleur of uitvoering onder de kostprijs uitkomt.
    const [keuze] = [...opties].sort((a, b) => b.voorraad - a.voorraad || b.inkoop - a.inkoop || a.code.localeCompare(b.code))
    const prijs = bereken(keuze.inkoop, reparatie, toestel.name, huidigJaar)
    const opmerkingen = [
      ...keuze.notities,
      kwaliteit === "Onbekend" && "schermkwaliteit niet herkend",
      !prijs.jaar && "introductiejaar onbekend",
    ].filter(Boolean)
    const status = !keuze.voorraad ? "niet op voorraad" : alternatief ? "alternatief" : opmerkingen.length ? "controleren" : "ok"
    return {
      toestel: toestel.name, deviceId: toestel.id, reparatie, kwaliteit, inkoop: keuze.inkoop, ...prijs,
      product: keuze.naam, code: keuze.code, voorraad: keuze.voorraad, varianten: opties.length,
      laagste: Math.min(...opties.map((o) => o.inkoop)), status, opmerking: opmerkingen.join("; "),
    }
  })
  prijzen.sort((a, b) =>
    a.toestel.localeCompare(b.toestel, "nl", { numeric: true }) || a.reparatie.localeCompare(b.reparatie) || a.verkoop - b.verkoop)
  return { prijzen, overgeslagen }
}

/** Wijzigingen voor de database. Alleen regels met status "ok"; bestaande prijzen blijven staan tenzij overschrijf. */
function planWijzigingen(prijzen, reparaties, overschrijf = false, vulAan = [], vervangScherm = []) {
  const aanvullen = new Set(vulAan.map(sleutel))
  const vervangen = new Set(vervangScherm.map(sleutel))
  const updates = []
  const perReparatie = new Map()
  for (const p of prijzen.filter((p) => p.status === "ok")) {
    const doc = reparaties.find((r) => r.deviceId === p.deviceId && (p.reparatie === SCHERM ? SCHERM_NAMEN.includes(r.name) : r.name === p.reparatie))
    if (!doc) continue
    if (!perReparatie.has(doc)) perReparatie.set(doc, [])
    perReparatie.get(doc).push(p)
  }
  for (const [doc, nieuw] of perReparatie) {
    if (nieuw[0].reparatie !== SCHERM) {
      if ((!doc.price || overschrijf) && doc.price !== nieuw[0].verkoop) updates.push({ id: doc.id, set: { price: nieuw[0].verkoop } })
      continue
    }
    if (vervangen.has(sleutel(nieuw[0].toestel))) {
      const screenQualities = nieuw.map((p) => ({ name: p.kwaliteit, price: p.verkoop, enabled: true }))
      updates.push({ id: doc.id, set: { price: Math.min(...screenQualities.map((q) => q.price)), screenQualities } })
      continue
    }
    const kwaliteiten = (doc.screenQualities || []).map((q) => ({ name: q.name, price: q.price, enabled: q.enabled }))
    const heeftPrijs = doc.price > 0 || kwaliteiten.some((q) => q.price > 0)
    if (heeftPrijs && !overschrijf) {
      if (!aanvullen.has(sleutel(nieuw[0].toestel))) continue
      // Zonder geprijsde kwaliteit toont de website de losse prijs als "Origineel": zo blijft die zichtbaar.
      if (!kwaliteiten.some((q) => q.price > 0)) {
        const origineel = kwaliteiten.find((q) => q.name === "Origineel")
        if (origineel) Object.assign(origineel, { price: doc.price, enabled: true })
        else kwaliteiten.push({ name: "Origineel", price: doc.price, enabled: true })
      }
      const ontbrekend = nieuw.filter((p) => !kwaliteiten.some((q) => q.name === p.kwaliteit && q.price > 0))
      if (!ontbrekend.length) continue
      for (const p of ontbrekend) {
        const q = kwaliteiten.find((q) => q.name === p.kwaliteit)
        if (q) Object.assign(q, { price: p.verkoop, enabled: true })
        else kwaliteiten.push({ name: p.kwaliteit, price: p.verkoop, enabled: true })
      }
      for (const q of kwaliteiten) if (!q.price) q.enabled = false
      updates.push({ id: doc.id, set: { screenQualities: kwaliteiten } })
      continue
    }
    for (const p of nieuw) {
      const q = kwaliteiten.find((q) => q.name === p.kwaliteit)
      if (q) Object.assign(q, { price: p.verkoop, enabled: true })
      else kwaliteiten.push({ name: p.kwaliteit, price: p.verkoop, enabled: true })
    }
    // Een lege kwaliteit zou anders als € 0 op de website staan.
    for (const q of kwaliteiten) if (!q.price) q.enabled = false
    const price = Math.min(...kwaliteiten.filter((q) => q.enabled).map((q) => q.price))
    updates.push({ id: doc.id, set: { price, screenQualities: kwaliteiten } })
  }
  return updates
}

// Puntkomma's en komma-decimalen, zodat Nederlandse Excel het direct goed opent.
function schrijfCsv(file, kop, rijen) {
  const cel = (v) => {
    const s = typeof v === "number" ? String(v).replace(".", ",") : String(v ?? "")
    return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  fs.writeFileSync(file, "﻿" + [kop, ...rijen].map((r) => r.map(cel).join(";")).join("\r\n"))
}

async function main() {
  const { MongoClient } = require("mongodb")
  const env = require("dotenv").parse(fs.readFileSync(path.join(root, ".env.local")))
  const args = process.argv.slice(2)
  const write = args.includes("--write")
  const overschrijf = args.includes("--overschrijf")
  const vulAan = args.find((a) => a.startsWith("--vul-aan="))?.slice("--vul-aan=".length).split(",") || []
  const vervangScherm = args.find((a) => a.startsWith("--vervang-scherm="))?.slice("--vervang-scherm=".length).split(",") || []
  const bron = args.find((a) => !a.startsWith("--")) || path.join(root, "tmp-data", "mondiparts.csv")
  const { producten, regelsMetProduct } = leesProducten(fs.readFileSync(bron, "utf8"))
  console.log(`${regelsMetProduct} productregels, ${producten.length} unieke producten`)
  if (regelsMetProduct > producten.length * 5) console.log("LET OP: bijna alles is dubbel. Controleer of de export wel alle pagina's bevat.")

  const client = await MongoClient.connect(env.MONGODB_URI)
  try {
    const db = client.db()
    const toestellen = await db.collection("devices").find({}, { projection: { _id: 0, id: 1, name: 1 } }).toArray()
    const { prijzen, overgeslagen } = maakPrijzen(producten, toestellen)
    const reparaties = await db.collection("repairs").find({ deviceId: { $in: [...new Set(prijzen.map((p) => p.deviceId))] } }).toArray()
    const huidig = (p) => {
      const doc = reparaties.find((r) => r.deviceId === p.deviceId && (p.reparatie === SCHERM ? SCHERM_NAMEN.includes(r.name) : r.name === p.reparatie))
      if (!doc) return "geen reparatieregel"
      if (p.status === "alternatief") return ""
      if (p.reparatie !== SCHERM) return doc.price || 0
      const eigen = doc.screenQualities?.find((q) => q.name === p.kwaliteit)?.price
      // Staat er al een schermprijs, dan slaat --write dit hele scherm over.
      const bestaand = Math.max(doc.price || 0, ...(doc.screenQualities || []).map((q) => q.price || 0))
      return eigen || (bestaand ? `scherm al geprijsd: ${bestaand}` : 0)
    }

    const uit = path.join(root, "tmp-data")
    fs.mkdirSync(uit, { recursive: true })
    schrijfCsv(path.join(uit, "preview-prijzen.csv"),
      ["status", "toestel", "reparatie", "kwaliteit", "inkoop ex btw", "btw 21%", "arbeid", "marge", "toeslag totaal", "berekend", "verkoopprijs", "huidige prijs", "leeftijdsklasse", "introductiejaar", "op voorraad", "varianten", "laagste inkoop", "product", "artikelcode", "opmerking"],
      prijzen.map((p) => [p.status, p.toestel, p.reparatie, p.kwaliteit, p.inkoop, p.btw, p.arbeid, p.marge, centen(p.arbeid + p.marge), p.berekend, p.verkoop, huidig(p), p.klasse, p.jaar, p.voorraad ? "ja" : "nee", p.varianten, p.laagste, p.product, p.code, p.opmerking]))
    schrijfCsv(path.join(uit, "niet-gekoppeld.csv"), ["product", "artikelcode", "inkoop ex btw", "reden"],
      overgeslagen.map((p) => [p.naam, p.code, p.inkoop, p.reden]))

    const updates = planWijzigingen(prijzen, reparaties, overschrijf, vulAan, vervangScherm)
    const tel = (status) => prijzen.filter((p) => p.status === status).length
    console.log(`${prijzen.length} prijsregels: ${["ok", "controleren", "niet op voorraad", "alternatief"].map((x) => `${tel(x)} ${x}`).join(", ")}`)
    console.log(`${overgeslagen.length} meldingen niet gekoppeld`)
    console.log(`voorbeeld: tmp-data/preview-prijzen.csv en tmp-data/niet-gekoppeld.csv`)
    console.log(`${updates.length} reparaties zouden een prijs krijgen`)
    if (!write) return console.log("proefdraai: niets in de database geschreven")
    if (!updates.length) return
    fs.mkdirSync(path.join(root, "backups"), { recursive: true })
    fs.writeFileSync(path.join(root, "backups", `prijzen-${new Date().toISOString().replace(/[:.]/g, "-")}.json`), JSON.stringify(reparaties))
    await db.collection("repairs").bulkWrite(updates.map((u) => ({ updateOne: { filter: { id: u.id }, update: { $set: { ...u.set, updatedAt: new Date() } } } })))
    console.log("geschreven (vorige waarden staan in backups/)")
  } finally {
    await client.close()
  }
}

module.exports = { leesProducten, onderdeel, schermKwaliteit, iphoneModellen, koppelToestellen, bereken, rond9, maakPrijzen, planWijzigingen }

if (require.main === module) main().catch((error) => { console.log(error.message); process.exit(1) })
