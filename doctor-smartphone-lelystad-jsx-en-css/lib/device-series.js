/** Deelt de toestellen van één merk op in modelseries, nieuwste serie eerst. */

import { brandKey } from "./brand-key"

const OTHER = "Overige modellen"

const rules = {
  apple: (n) => {
    if (/duo/i.test(n)) return "iPhone 18-serie"
    if (/\bSE\b/.test(n)) return "iPhone SE"
    if (/^iPhone X/i.test(n)) return "iPhone X-serie"
    const m = n.match(/^iPhone (\d+)/i)
    return m && `iPhone ${m[1]}-serie`
  },
  "samsung-s-serie": (n) => {
    const m = n.match(/S(\d+)/)
    return m && `Galaxy S${m[1]}-serie`
  },
  "samsung-a-serie": (n) => {
    if (/\(20\d\d\)/.test(n)) return "Galaxy A (2015–2018)"
    const m = n.match(/A(\d+)/)
    return m && `Galaxy A${m[1].startsWith("0") ? "0" : m[1][0] + "0"}-serie`
  },
  "samsung-z-serie": (n) => (/flip/i.test(n) ? "Galaxy Z Flip" : /fold/i.test(n) ? "Galaxy Z Fold" : null),
  "samsung-note-serie": (n) => {
    const m = n.match(/Note (\d+)/)
    if (m && Number(m[1]) >= 10) return `Galaxy Note ${m[1]}-serie`
    return "Galaxy Note 9 en ouder"
  },
  google: (n) => {
    if (/nexus/i.test(n)) return "Google Nexus"
    if (/^Pixel Fold$/i.test(n)) return "Pixel 7-serie"
    const m = n.match(/^Pixel (\d+)/i)
    return m ? `Pixel ${m[1]}-serie` : /^Pixel/i.test(n) ? "Pixel 1-serie" : null
  },
  oneplus: (n) => {
    if (/nord/i.test(n)) return "OnePlus Nord"
    if (/open/i.test(n)) return "OnePlus Open"
    const m = n.match(/^OnePlus (\d+)/i)
    return m && Number(m[1]) >= 7 ? `OnePlus ${m[1]}-serie` : "OnePlus 6 en ouder"
  },
  xiaomi: (n) => {
    const note = n.match(/^Redmi Note ?(\d*)/i)
    if (note) {
      const v = Number(note[1])
      return v >= 13 ? "Redmi Note 13 t/m 15" : v >= 9 ? "Redmi Note 9 t/m 12" : "Redmi Note 8 en ouder"
    }
    if (/^Redmi/i.test(n)) return "Redmi"
    if (/^Poco/i.test(n)) return "Poco"
    const m = n.match(/^Xiaomi (\d+)/i)
    return m ? `Xiaomi ${m[1]}-serie` : /\bMi\b/.test(n) ? "Xiaomi Mi" : null
  },
  oppo: (n) => (/find/i.test(n) ? "Oppo Find" : /reno/i.test(n) ? "Oppo Reno" : /\bA\d/.test(n) ? "Oppo A" : /\bRX?\d/.test(n) ? "Oppo R" : null),
  huawei: (n) => (/pura/i.test(n) ? "Huawei Pura" : /p smart/i.test(n) ? "Huawei P Smart" : /mate/i.test(n) ? "Huawei Mate" : /nova/i.test(n) ? "Huawei Nova" : /\bY\d/.test(n) ? "Huawei Y" : /\bP\d/.test(n) ? "Huawei P" : null),
  "samsung-overig": (n) => (/xcover/i.test(n) ? "Galaxy Xcover" : /\bM\d/.test(n) ? "Galaxy M" : /\bJ\d/.test(n) ? "Galaxy J" : null),
  sony: (n) => {
    const series = n.match(/^Sony Xperia (XZ|XA|X|Z|L|10|5|1)(?![a-z0-9])/i) || n.match(/^Sony Xperia (XZ|XA|X|Z|L)/i)
    return series && `Xperia ${series[1].toUpperCase()}`
  },
  motorola: (n) =>
    /razr/i.test(n) ? "Motorola Razr" : /edge/i.test(n) ? "Motorola Edge" : /^Moto G/i.test(n) ? "Moto G" : /^Moto E/i.test(n) ? "Moto E"
      : /^Moto [XZ]/i.test(n) ? "Moto X & Z" : /one/i.test(n) ? "Motorola One" : null,
  nokia: (n) => (/lumia/i.test(n) ? "Nokia Lumia" : /^HMD/i.test(n) ? "HMD" : /^Nokia X?[GCXR]+\d/i.test(n) ? "Nokia C, G & X" : "Nokia Android"),
  lg: (n) => {
    const series = n.match(/^LG (Velvet|Wing|G|V|K|Q)/i)
    return series && (/velvet|wing/i.test(series[1]) ? "LG Velvet & Wing" : `LG ${series[1].toUpperCase()}-serie`)
  },
  "samsung-tab-overig": (n) => (/active/i.test(n) ? "Galaxy Tab Active" : /note/i.test(n) ? "Galaxy Note-tablets" : "Galaxy Tab (ouder)"),
  "apple-ipad": (n) => (/pro/i.test(n) ? "iPad Pro" : /air/i.test(n) ? "iPad Air" : /mini/i.test(n) ? "iPad Mini" : /^iPad/i.test(n) ? "iPad (standaard)" : null),
  "samsung-tab-s": (n) => {
    const m = n.match(/Tab S ?(\d+)/i)
    return m && Number(m[1]) >= 6 ? `Galaxy Tab S${m[1]}-serie` : "Galaxy Tab S5 en ouder"
  },
  "samsung-tab-a": (n) => (/A1[01]|A9(?!\.)|A8 10|A7 Lite/i.test(n) ? "Galaxy Tab A (2021 en nieuwer)" : "Galaxy Tab A (2015–2020)"),
}

// Waar de volgorde van de modellen niet vanzelf "nieuwste eerst" oplevert.
const fixedOrder = {
  "samsung-a-serie": ["A50", "A30", "A20", "A10", "A00", "A70", "A40", "A80"].map((s) => `Galaxy ${s}-serie`),
}

export function groupBySeries(devices, brandId) {
  const key = brandKey(brandId)
  const groups = new Map()
  for (const device of devices) {
    // Tablets van een telefoonmerk krijgen een eigen groep.
    const isExtraTablet = device.type === "tablet" && !/ipad|tab-/.test(key)
    const label = isExtraTablet ? "Tablets" : rules[key]?.(device.name) || OTHER
    if (!groups.has(label)) groups.set(label, [])
    groups.get(label).push(device)
  }
  const order = fixedOrder[key] || []
  const rank = (label) => (label === OTHER ? 1000 : order.includes(label) ? order.indexOf(label) : 500)
  return [...groups].map(([label, items]) => ({ label, devices: items })).sort((a, b) => rank(a.label) - rank(b.label))
}
