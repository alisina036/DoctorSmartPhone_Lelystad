"use server"

import connectDB from "@/lib/mongodb"
import mongoose from "mongoose"
import { Quote } from "@/lib/models/Quote"
import { hasDatabase } from "@/lib/database"
import { requireAdmin } from "@/lib/require-admin"
import { computeTotals, VALID_DAYS } from "@/lib/quote"
import { buildQuoteEmail } from "@/lib/quote-email"
import { isMailConfigured, sendMail } from "@/lib/mailer"
import { siteConfig } from "@/config/siteConfig"

const plain = (doc) => JSON.parse(JSON.stringify(doc))
const money = (v) => {
  const n = Number(String(v).replace(",", "."))
  return Number.isFinite(n) && n >= 0 && n <= 10000 ? Math.round(n * 100) / 100 : null
}
const text = (v, max) => String(v ?? "").trim().slice(0, max)
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || "").trim())

async function nextNumber() {
  const year = new Date().getFullYear()
  const counters = mongoose.connection.db.collection("counters")
  const res = await counters.findOneAndUpdate({ _id: `quote-${year}` }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" })
  const seq = (res?.value ?? res)?.seq ?? 1
  return `OF-${year}-${String(seq).padStart(4, "0")}`
}

export async function saveQuote(input) {
  await requireAdmin()
  if (!hasDatabase()) return { ok: false, error: "Demo-modus: er is geen database gekoppeld." }
  const rawLines = Array.isArray(input?.lines) ? input.lines : []
  if (rawLines.length === 0) return { ok: false, error: "Voeg minstens één reparatie toe." }
  if (rawLines.length > 40) return { ok: false, error: "Te veel regels in één offerte." }
  const lines = []
  for (const l of rawLines) {
    const price = money(l?.price)
    const name = text(l?.name, 140)
    if (!name || price === null) return { ok: false, error: "Controleer de reparaties: elke regel heeft een naam en een prijs van 0 tot 10.000 nodig." }
    const w = l?.warrantyMonths == null || l.warrantyMonths === "" ? null : Number(l.warrantyMonths)
    lines.push({ repairId: text(l?.repairId, 80), deviceName: text(l?.deviceName, 80), name, quality: text(l?.quality, 60), price, warrantyMonths: Number.isInteger(w) && w >= 0 && w <= 120 ? w : null, custom: !!l?.custom })
  }
  const email = text(input?.customer?.email, 120)
  if (email && !isEmail(email)) return { ok: false, error: "Het e-mailadres van de klant lijkt niet te kloppen." }
  const totals = computeTotals(lines, input?.discount)
  const days = Math.min(Math.max(Number(input?.validDays) || VALID_DAYS, 1), 90)
  const base = {
    customer: { name: text(input?.customer?.name, 100), email, phone: text(input?.customer?.phone, 40) },
    note: text(input?.note, 1000),
    lines,
    discount: totals.discount,
    subtotal: totals.subtotal,
    total: totals.total,
  }
  try {
    await connectDB()
    if (input?.id) {
      const quote = await Quote.findByIdAndUpdate(input.id, { $set: base }, { new: true })
      if (!quote) return { ok: false, error: "Deze offerte bestaat niet meer." }
      return { ok: true, quote: plain(quote) }
    }
    const number = await nextNumber()
    const quote = await Quote.create({ ...base, number, validUntil: new Date(Date.now() + days * 86400000) })
    return { ok: true, quote: plain(quote) }
  } catch (error) {
    console.error("Offerte opslaan mislukt:", error)
    return { ok: false, error: "Opslaan is mislukt. Probeer het opnieuw." }
  }
}

export async function listQuotes() {
  await requireAdmin()
  if (!hasDatabase()) return []
  await connectDB()
  const quotes = await Quote.find().sort({ createdAt: -1 }).limit(30).select("number status customer total createdAt").lean()
  return plain(quotes)
}

export async function loadQuote(id) {
  await requireAdmin()
  if (!hasDatabase() || !id) return null
  await connectDB()
  const quote = await Quote.findById(id).lean()
  return quote ? plain(quote) : null
}

export async function setQuoteStatus(id, status) {
  await requireAdmin()
  if (!["concept", "verzonden", "akkoord", "afgewezen"].includes(status)) return { ok: false, error: "Onbekende status." }
  await connectDB()
  const quote = await Quote.findByIdAndUpdate(id, { $set: { status } }, { new: true }).lean()
  return quote ? { ok: true } : { ok: false, error: "Offerte niet gevonden." }
}

export async function emailQuote(id) {
  await requireAdmin()
  if (!isMailConfigured()) return { ok: false, error: "E-mail is nog niet ingesteld. Print de offerte of sla hem op als PDF." }
  await connectDB()
  const quote = await Quote.findById(id).lean()
  if (!quote) return { ok: false, error: "Sla de offerte eerst op." }
  if (!isEmail(quote.customer?.email)) return { ok: false, error: "Vul een geldig e-mailadres van de klant in en sla op." }
  try {
    await sendMail({
      to: quote.customer.email,
      replyTo: siteConfig.email,
      subject: `Offerte ${quote.number} van ${siteConfig.name}`,
      html: buildQuoteEmail(quote),
    })
    await Quote.updateOne({ _id: id }, { $set: { status: "verzonden", sentAt: new Date() } })
    return { ok: true }
  } catch (error) {
    console.error("Offerte mailen mislukt:", error?.message)
    return { ok: false, error: "Versturen is mislukt. Controleer de mailinstellingen of print de offerte." }
  }
}
