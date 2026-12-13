/**
 * Zoeken dat spelfouten vergeeft ("ifone 15", "samsng galxy s24", "huwaei").
 * Woorden met cijfers (15, s24, a54) moeten kloppen: "s23" mag nooit "s22" opleveren.
 */

import { brandKey } from "./brand-key"

// Veelvoorkomende spellingen die te ver van het echte woord afliggen of dubbelzinnig zijn.
const SYNONYMS = {
  ifon: "iphone", ifoon: "iphone", aifon: "iphone", aifoon: "iphone", iphon: "iphone",
  samsun: "samsung", samson: "samsung", samsong: "samsung",
  ipet: "ipad", aipad: "ipad",
  plus: "plus", "+": "plus",
  tablets: "tablet", telefoon: "", toestel: "", reparatie: "", voor: "",
}

// Extra zoekwoorden per merkgroep, naast de merk- en modelnaam.
const BRAND_WORDS = {
  apple: "apple iphone",
  "apple-ipad": "apple ipad tablet",
  "samsung-s-serie": "samsung galaxy",
  "samsung-a-serie": "samsung galaxy",
  "samsung-z-serie": "samsung galaxy",
  "samsung-note-serie": "samsung galaxy",
  "samsung-tab-s": "samsung galaxy tablet",
  "samsung-tab-a": "samsung galaxy tablet",
  google: "google pixel",
  xiaomi: "xiaomi redmi",
  "samsung-overig": "samsung galaxy",
  "samsung-tab-overig": "samsung galaxy tablet",
  sony: "sony xperia",
  motorola: "motorola moto",
  nokia: "nokia hmd",
}

export function tokenize(text) {
  return String(text ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\+/g, " plus ")
    .replace(/([a-z]{3,})(\d)/g, "$1 $2") // iphone15 -> iphone 15
    .replace(/(\d)([a-z]{3,})/g, "$1 $2") // 15pro -> 15 pro
    .replace(/promax/g, "pro max")
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

function queryTokens(query) {
  const tokens = tokenize(query).map((t) => SYNONYMS[t] ?? t).filter(Boolean)
  // "s 24" -> "s24"
  for (let i = 0; i < tokens.length - 1; i++) {
    if (/^[saz]$/.test(tokens[i]) && /^\d+$/.test(tokens[i + 1])) tokens.splice(i, 2, tokens[i] + tokens[i + 1])
  }
  return tokens
}

/** Damerau-Levenshtein: invoegen, weglaten, vervangen en omwisselen tellen elk als één fout. */
function distance(a, b) {
  let previous2 = []
  let previous = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const row = [i]
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      row[j] = Math.min(previous[j] + 1, row[j - 1] + 1, previous[j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], previous2[j - 2] + 1)
    }
    previous2 = previous
    previous = row
  }
  return previous[b.length]
}

const allowedTypos = (length) => (length <= 2 ? 0 : length <= 4 ? 1 : length <= 7 ? 2 : 3)

/** Strafpunten voor één zoekwoord tegen één woord; null = geen match. */
function tokenScore(token, word) {
  if (token === word) return 0
  if (word.startsWith(token)) return 1
  if (/\d/.test(token)) return token.length >= 2 && word.includes(token) ? 2 : null
  if (token.length >= 3 && word.includes(token)) return 2
  const max = allowedTypos(token.length)
  if (!max || /\d/.test(word) || word.length < 3) return null
  // Korte woorden moeten minstens dezelfde beginletter hebben, anders lijkt alles op alles.
  if (token.length <= 4 && token[0] !== word[0]) return null
  // Ook tegen het begin van het woord, zodat een half getypte fout al treft.
  const errors = Math.min(distance(token, word), word.length > token.length + 1 ? distance(token, word.slice(0, token.length)) + 1 : Infinity)
  return errors <= max ? 2 + errors : null
}

/**
 * Bereidt een lijst voor op snel zoeken. `toText` geeft de doorzoekbare tekst,
 * `toBrand` (optioneel) de merk-id voor extra zoekwoorden.
 */
export function createIndex(items, toText, toBrand) {
  return items.map((item) => {
    const own = tokenize(toText(item))
    const extra = tokenize(BRAND_WORDS[brandKey(toBrand?.(item))] ?? "")
    return { item, own, words: [...new Set([...own, ...extra])] }
  })
}

/** Alle treffers, beste eerst. Een lege zoekopdracht geeft alles in de oorspronkelijke volgorde. */
export function search(index, query) {
  const tokens = queryTokens(query)
  if (!tokens.length) return index.map((entry) => entry.item)

  const hasNumber = tokens.some((token) => /\d/.test(token))
  const results = []
  for (const entry of index) {
    let score = 0
    const used = new Set()
    const matches = tokens.every((token) => {
      let best = null
      let bestWord
      for (const word of entry.words) {
        const s = tokenScore(token, word)
        if (s !== null && (best === null || s < best)) {
          best = s
          bestWord = word
        }
      }
      if (best === null) return false
      used.add(bestWord)
      score += best
      return true
    })
    if (!matches) continue
    // Is er een modelnummer getypt, dan wint bij gelijke fouten de naam met de minste extra woorden:
    // "15 Pro" vóór "15 Pro Max". Zonder nummer blijft de volgorde nieuw -> oud.
    const leftover = hasNumber ? entry.own.filter((word) => !used.has(word)).length : 0
    results.push({ item: entry.item, score: score * 10 + leftover })
  }
  return results.sort((a, b) => a.score - b.score).map((r) => r.item)
}

/** Voor kleine lijsten: in één keer indexeren en zoeken. */
export function fuzzyFilter(items, toText, query) {
  return String(query ?? "").trim() ? search(createIndex(items, toText), query) : items
}
