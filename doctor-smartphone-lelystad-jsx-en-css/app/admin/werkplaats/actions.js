"use server"

import connectDB from "@/lib/mongodb"
import mongoose from "mongoose"
import { RepairTicket } from "@/lib/models/RepairTicket"
import { hasDatabase } from "@/lib/database"
import { requireAdmin } from "@/lib/require-admin"
import { OPEN_TICKET_STATUSES, TICKET_STATUSES } from "@/lib/repair-ticket"
import { buildIntakeEmail, buildReadyEmail } from "@/lib/repair-ticket-email"
import { describeMailError, isMailConfigured, sendMail, shopAddress } from "@/lib/mailer"
import { siteConfig } from "@/config/siteConfig"

const plain = (doc) => JSON.parse(JSON.stringify(doc))
const text = (v, max) => String(v ?? "").trim().slice(0, max)
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || "").trim())
const money = (v) => {
  if (v === null || v === undefined || v === "") return null
  const n = Number(String(v).replace(",", "."))
  return Number.isFinite(n) && n >= 0 && n <= 10000 ? Math.round(n * 100) / 100 : undefined // undefined = ongeldig
}
const escapeRegex = (v) => String(v).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
const NO_DB = { ok: false, error: "Demo-modus: er is geen database gekoppeld." }

async function nextNumber() {
  const year = new Date().getFullYear()
  const counters = mongoose.connection.db.collection("counters")
  const res = await counters.findOneAndUpdate({ _id: `repair-${year}` }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" })
  const seq = (res?.value ?? res)?.seq ?? 1
  return `REP-${year}-${String(seq).padStart(4, "0")}`
}

/** Verstuurt de inname- of ophaalmail. Geeft { ok } of { ok:false, error } terug; gooit nooit, zodat het ticket altijd bewaard blijft. */
async function mailTicket(ticket, kind) {
  if (!isMailConfigured()) return { ok: false, error: describeMailError(null) }
  if (!isEmail(ticket.customer?.email)) return { ok: false, error: "Er is geen geldig e-mailadres van de klant." }
  const shop = shopAddress()
  try {
    await sendMail({
      to: ticket.customer.email,
      replyTo: siteConfig.email,
      // Kopie naar de winkel, zodat elke klantmail ook daar in de mailbox staat.
      bcc: shop && shop.toLowerCase() !== String(ticket.customer.email).toLowerCase() ? shop : undefined,
      subject:
        kind === "ready"
          ? `Uw toestel is klaar om op te halen (${ticket.number})`
          : `Ontvangstbevestiging reparatie ${ticket.number} – ${siteConfig.name}`,
      html: kind === "ready" ? buildReadyEmail(ticket) : buildIntakeEmail(ticket),
    })
    await RepairTicket.updateOne({ _id: ticket._id }, { $set: kind === "ready" ? { readyMailAt: new Date() } : { intakeMailAt: new Date() } })
    return { ok: true }
  } catch (error) {
    console.error("Reparatiemail mislukt:", error?.code || "", error?.responseCode || "", error?.message)
    return { ok: false, error: describeMailError(error) }
  }
}

/** Maakt een ticket en mailt de klant een bevestiging. Het ticket blijft bewaard als de mail mislukt. */
export async function createTicket(input) {
  await requireAdmin()
  if (!hasDatabase()) return NO_DB
  const name = text(input?.customer?.name, 100)
  const email = text(input?.customer?.email, 120)
  if (!name) return { ok: false, error: "Vul de naam van de klant in." }
  if (!isEmail(email)) return { ok: false, error: "Vul een geldig e-mailadres in: de klant krijgt hier de bevestiging en de ophaalmail." }
  const deviceName = text(input?.device?.name, 120)
  if (!deviceName) return { ok: false, error: "Vul het toestel in." }
  const rawRepairs = Array.isArray(input?.repairs) ? input.repairs.slice(0, 30) : []
  const repairs = []
  for (const r of rawRepairs) {
    const rn = text(r?.name, 140)
    const price = money(r?.price)
    if (!rn || price === undefined) return { ok: false, error: "Controleer de reparaties: elke regel heeft een naam en een geldige prijs nodig." }
    repairs.push({ repairId: text(r?.repairId, 80), name: rn, quality: text(r?.quality, 60), price, custom: !!r?.custom })
  }
  const description = text(input?.description, 1500)
  if (repairs.length === 0 && !description) return { ok: false, error: "Kies een reparatie of beschrijf de klacht." }
  const amount = money(input?.amount)
  if (amount === undefined) return { ok: false, error: "De afgesproken prijs moet een bedrag van 0 tot 10.000 zijn." }
  try {
    await connectDB()
    const ticket = await RepairTicket.create({
      number: await nextNumber(),
      customer: { name, email, phone: text(input?.customer?.phone, 40) },
      device: { id: text(input?.device?.id, 80), name: deviceName },
      imei: text(input?.imei, 40),
      pin: text(input?.pin, 40),
      repairs,
      description,
      notes: text(input?.notes, 1500),
      amount,
    })
    const mail = await mailTicket(ticket.toObject(), "intake")
    const saved = await RepairTicket.findById(ticket._id).lean() // zonder pincode, met bijgewerkte mailtijd
    return { ok: true, ticket: plain(saved), mail }
  } catch (error) {
    console.error("Ticket opslaan mislukt:", error)
    return { ok: false, error: "Opslaan is mislukt. Probeer het opnieuw." }
  }
}

/** Tickets voor het overzicht. Standaard alles wat nog bij ons ligt; status "alles" toont ook opgehaalde toestellen. */
export async function listTickets(filter = {}) {
  await requireAdmin()
  if (!hasDatabase()) return []
  await connectDB()
  const where = {}
  if (TICKET_STATUSES.includes(filter?.status)) where.status = filter.status
  else if (filter?.status !== "alles") where.status = { $in: OPEN_TICKET_STATUSES }
  const term = String(filter?.q || "").trim().slice(0, 60)
  if (term) {
    const rx = new RegExp(escapeRegex(term), "i")
    where.$or = [{ number: rx }, { "customer.name": rx }, { "customer.phone": rx }, { "customer.email": rx }, { "device.name": rx }, { imei: rx }]
  }
  const tickets = await RepairTicket.find(where).sort({ createdAt: -1 }).limit(150).lean()
  // De pincode is select:false; alleen of er een is gaat mee, zodat het scherm "Toon pincode" kan aanbieden.
  const withPin = new Set((await RepairTicket.find({ _id: { $in: tickets.map((t) => t._id) }, pin: { $ne: "" } }).select("+pin").lean()).map((t) => String(t._id)))
  return plain(tickets.map((t) => ({ ...t, hasPin: withPin.has(String(t._id)) })))
}

/** Aantal toestellen dat nog bij ons ligt, en hoeveel daarvan klaar zijn (voor het getal op het tabblad). */
export async function countTickets() {
  await requireAdmin()
  if (!hasDatabase()) return { open: 0, ready: 0 }
  await connectDB()
  const [open, ready] = await Promise.all([RepairTicket.countDocuments({ status: { $in: OPEN_TICKET_STATUSES } }), RepairTicket.countDocuments({ status: "klaar" })])
  return { open, ready }
}

/** Toont de pincode, alleen op verzoek van de beheerder. */
export async function revealTicketPin(id) {
  await requireAdmin()
  await connectDB()
  const t = await RepairTicket.findById(id).select("+pin").lean()
  if (!t) return { ok: false, error: "Ticket niet gevonden." }
  return { ok: true, pin: t.pin || "" }
}

/** Past prijs en opmerkingen aan (de rest van het ticket blijft zoals bij inname). */
export async function updateTicket(id, input) {
  await requireAdmin()
  await connectDB()
  const patch = {}
  if ("amount" in (input || {})) {
    const amount = money(input.amount)
    if (amount === undefined) return { ok: false, error: "De prijs moet een bedrag van 0 tot 10.000 zijn." }
    patch.amount = amount
  }
  if ("notes" in (input || {})) patch.notes = text(input.notes, 1500)
  const t = await RepairTicket.findByIdAndUpdate(id, { $set: patch }, { new: true }).lean()
  return t ? { ok: true, ticket: plain(t) } : { ok: false, error: "Ticket niet gevonden." }
}

/**
 * Wijzigt de status. "klaar" mailt de klant (tenzij mail:false); "opgehaald" wist de pincode.
 * Bij "klaar" mag een definitief bedrag worden meegegeven, dat dan ook in de mail staat.
 */
export async function setTicketStatus(id, status, options = {}) {
  await requireAdmin()
  if (!TICKET_STATUSES.includes(status)) return { ok: false, error: "Onbekende status." }
  await connectDB()
  const set = { status }
  if ("amount" in options) {
    const amount = money(options.amount)
    if (amount === undefined) return { ok: false, error: "De prijs moet een bedrag van 0 tot 10.000 zijn." }
    set.amount = amount
  }
  if (status === "klaar") set.readyAt = new Date()
  if (status === "opgehaald") {
    set.pickedUpAt = new Date()
    set.pin = "" // een toegangscode bewaren we niet langer dan nodig
  }
  const ticket = await RepairTicket.findByIdAndUpdate(id, { $set: set }, { new: true }).lean()
  if (!ticket) return { ok: false, error: "Ticket niet gevonden." }
  const result = { ok: true, ticket: plain(ticket) }
  if (status === "klaar" && options.mail !== false) {
    result.mail = await mailTicket(ticket, "ready")
    if (result.mail.ok) result.ticket = plain(await RepairTicket.findById(id).lean())
  }
  return result
}

/** Stuurt de inname- of ophaalmail opnieuw. */
export async function resendTicketMail(id, kind) {
  await requireAdmin()
  await connectDB()
  const ticket = await RepairTicket.findById(id).lean()
  if (!ticket) return { ok: false, error: "Ticket niet gevonden." }
  const mail = await mailTicket(ticket, kind === "ready" ? "ready" : "intake")
  return mail.ok ? { ok: true, ticket: plain(await RepairTicket.findById(id).lean()) } : mail
}
