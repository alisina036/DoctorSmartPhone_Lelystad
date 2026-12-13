// Herkent Samsung-modellen in MondiParts-titels, voor scripts/mondiparts-prijzen.js.

// Tablets worden op modelcode gekoppeld (letter + eerste twee cijfers); de namen in titels lopen te veel uiteen.
const TABLETS = {
  T58: "Tab A 10.1 (2016)", T51: "Tab A 10.1 (2019)", T29: "Tab A 8.0 (2019)", T59: "Tab A 10.5 (2018)", T50: "Tab A7 10.4 (2020)",
  T22: "Tab A7 Lite", X20: "Tab A8 10.5 (2021)", X11: "Tab A9", X21: "Tab A9 Plus", X13: "Tab A11", X23: "Tab A11 Plus",
  T55: "Tab A 9.7 (2015)", T28: "Tab A 7.0 (2016)", T38: "Tab A 8.0 (2017)", T35: "Tab A 8.0 (2015)", T30: "Tab A 8.4 (2020)",
  T56: "Tab E 9.6", T37: "Tab E 8.0", T53: "Tab 4 10.1", T33: "Tab 4 8.0", T23: "Tab 4 7.0", P52: "Tab 3 10.1", T31: "Tab 3 8.0",
  T21: "Tab 3 7.0", T11: "Tab 3 Lite 7.0", T80: "Tab S 10.5", T70: "Tab S 8.4", T81: "Tab S2 9.7", T71: "Tab S2 8.0",
  T82: "Tab S3 9.7", T83: "Tab S4 10.5", T72: "Tab S5e", T86: "Tab S6", P61: "Tab S6 Lite", P62: "Tab S6 Lite", T87: "Tab S7",
  T97: "Tab S7 Plus", T73: "Tab S7 FE", X70: "Tab S8", X80: "Tab S8 Plus", X90: "Tab S8 Ultra", X71: "Tab S9", X81: "Tab S9 Plus",
  X91: "Tab S9 Ultra", X51: "Tab S9 FE", X61: "Tab S9 FE Plus", X40: "Tab S10 Lite", X52: "Tab S10 FE", X62: "Tab S10 FE Plus",
  X82: "Tab S10 Plus", X92: "Tab S10 Ultra", P90: "Note Pro 12.2", P60: "Note 10.1 (2014)", T52: "Tab Pro 10.1", T32: "Tab Pro 8.4",
  T36: "Tab Active", T39: "Tab Active2", T57: "Tab Active3", T63: "Tab Active4 Pro", X30: "Tab Active5", T54: "Tab Active Pro",
}

const isSamsung = (naam) => /galaxy|\btab [a-z]\b|^battery cover service pack s\d/i.test(naam) && !/ipad|iphone|pixel|oppo|moto/i.test(naam)

const hoofdletter = (s) => s.charAt(0).toUpperCase() + s.slice(1)
const VARIANT = { "+": "Plus", plus: "Plus", ultra: "Ultra", ul: "Ultra", fe: "FE", lite: "Lite", active: "Active", mini: "Mini", neo: "Neo", zoom: "Zoom", core: "Core", star: "Star", prime: "Prime" }

/** Modellen in een titel als [{ naam, vijfG }]; tablets alleen via hun modelcode. */
function samsungModellen(titel) {
  const zonderOnderdeelnummers = titel.replace(/\b(GH\d\d|SM)-\w+|\bEB-?[A-Z]{2}\w+|\bBG\d{3}\w+/gi, " ")
  const modellen = []
  const voeg = (naam, vijfG = false) => { if (!modellen.some((m) => m.naam === naam)) modellen.push({ naam, vijfG }) }

  if (/\btab\b|note (10\.1|pro|8\.0)/i.test(zonderOnderdeelnummers)) {
    for (const [, letter, cijfers] of zonderOnderdeelnummers.matchAll(/\b([TPX])(\d{2})\d{1,2}\b/g)) {
      const naam = TABLETS[letter + cijfers]
      if (naam) voeg(`Galaxy ${naam}`)
    }
    return modellen
  }

  // Modelcodes (A705, G973) zijn geen modelnamen.
  let rest = zonderOnderdeelnummers.toLowerCase().replace(/\b[agnmjf]\d{3}[a-z]{0,2}\b/g, " ")
  const begin = rest.search(/galaxy|\b(s\d|note ?\d|z ?(flip|fold))/)
  if (begin < 0) return []
  rest = rest.slice(begin)
  const eet = (patroon) => {
    const m = rest.match(patroon)
    if (m) rest = rest.slice(m[0].length)
    return m
  }
  let vorige = null

  for (;;) {
    eet(/^[\s/]*(samsung\s*)?(galaxy\s*)?/)
    let m
    let naam = null
    if ((m = eet(/^z ?(flip|fold) ?(\d)?(?![a-z0-9])/))) {
      naam = `Z ${hoofdletter(m[1])}${m[2] || ""}`
      if (eet(/^\s*fe(?![a-z])/)) naam += " FE"
    } else if ((m = eet(/^note ?(\d{1,2})(?![a-z0-9.])/))) {
      const v = eet(/^\s*(ultra|plus|\+|lite|fe|neo|edge)(?![a-z])/)?.[1]
      naam = `Note ${m[1]}${v ? ` ${v === "edge" ? "Edge" : VARIANT[v]}` : ""}`
    } else if ((m = eet(/^s ?(\d{1,2})(e(?![a-z]))?/))) {
      naam = `S${m[1]}${m[2] || ""}`
      if (eet(/^\s*edge(?![a-z])/)) naam += eet(/^\s*(plus|\+)/) ? " Edge Plus" : " Edge"
      else {
        const v = eet(/^\s*(\+|(plus|ultra|ul|fe|lite|active|mini|neo|zoom)(?![a-z]))/)?.[1]
        if (v) naam += ` ${VARIANT[v]}`
      }
    } else if ((m = eet(/^([amj]) ?(\d{1,2})(s|e)?(?![a-z0-9])/))) {
      naam = `${m[1].toUpperCase()}${m[2]}${m[3] || ""}`
      // Een "+" telt alleen als hij aan het model vastzit: "A30s +Lens" is geen Plus.
      const v = eet(/^(\+(?!\s*lens)|\s*(plus|core|star|prime|lite)(?![a-z]))/)?.[1]?.trim()
      if (v) naam += ` ${VARIANT[v]}`
    } else if ((m = eet(/^xcover ?(pro|\d\w?)(?![a-z0-9])/))) {
      naam = `Xcover ${m[1] === "pro" ? "Pro" : m[1]}`
      if (eet(/^\s*pro(?![a-z])/)) naam += " Pro"
    } else if (vorige && (m = eet(/^(plus|\+|ultra|fe)(?![a-z])/))) {
      // "S22/Plus/Ultra": alleen de uitvoering, het nummer komt van ervoor.
      naam = `${vorige.split(" ")[0]} ${VARIANT[m[1]]}`
    } else break

    const jaar = eet(/^\s*\(?\s*(20[12]\d)\s*\)?/)?.[1]
    let vijfG = false
    let net
    while ((net = eet(/^\s*[-/]?\s*(4g|5g|lte)(?![a-z0-9])/))) vijfG ||= net[1] === "5g"
    voeg(`Galaxy ${naam}${jaar ? ` (${jaar})` : ""}`, vijfG)
    vorige = naam
    if (!/^\s*\/|^\s*\/?\s*galaxy/.test(rest)) break
  }
  return modellen
}

/** Zoekt het toestel bij een model; alleen als er precies één kandidaat is. */
function zoekSamsung(model, index, sleutel) {
  const basis = sleutel(model.naam)
  const direct = (model.vijfG && index.get(`${basis} 5g`)) || index.get(basis) || (!model.vijfG && index.get(`${basis} 5g`))
  if (direct) return direct
  // "A8 Plus" zonder jaartal kan alleen als er maar één uitvoering met een jaartal is.
  const metJaar = [...index.keys()].filter((k) => k.startsWith(`${basis} 20`) && k.length === basis.length + 5)
  if (metJaar.length === 1) return index.get(metJaar[0])
  // De J4 en J6 staan in de database zonder jaartal.
  return (/^j[46]( plus)? 2018$/.test(basis) && index.get(basis.replace(" 2018", ""))) || null
}

module.exports = { isSamsung, samsungModellen, zoekSamsung }
