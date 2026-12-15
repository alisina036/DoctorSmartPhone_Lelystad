export const runtime = "nodejs"

import { NextResponse } from "next/server"
import connectDB from "@/lib/mongodb"
import { QuoteRequest } from "@/lib/models/QuoteRequest"
import { hasDatabase } from "@/lib/database"
import { allowAttempt, clientKey } from "@/lib/rate-limit"
import { describeMailError, isMailConfigured, sendMail, shopAddress } from "@/lib/mailer"
import { siteConfig } from "@/config/siteConfig"

const text = (v, max) => String(v ?? "").trim().slice(0, max)
const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || "").trim())
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c])

// Publiek formulier "Offerte aanvragen". Alleen POST; de beheerder leest de aanvragen via /admin/offerte.
export async function POST(request) {
  if (!hasDatabase()) return NextResponse.json({ error: "Aanvragen is nu niet mogelijk. Bel of app ons gerust." }, { status: 503 })
  let data
  try {
    data = await request.json()
  } catch {
    return NextResponse.json({ error: "Ongeldige aanvraag." }, { status: 400 })
  }

  // Honeypot en minimale invultijd: bots vullen het verborgen veld in of sturen direct na het laden.
  const tooFast = Number.isFinite(Number(data?.openedAt)) && Date.now() - Number(data.openedAt) < 2500
  if (text(data?.website, 200) || tooFast) return NextResponse.json({ ok: true }) // doe alsof het gelukt is

  const name = text(data?.name, 100)
  const email = text(data?.email, 120)
  if (name.length < 2) return NextResponse.json({ error: "Vul je naam in." }, { status: 400 })
  if (!isEmail(email)) return NextResponse.json({ error: "Vul een geldig e-mailadres in." }, { status: 400 })

  try {
    const key = clientKey(request)
    const allowed = await allowAttempt("quote-request", key, [
      { windowSeconds: 3600, max: 4 },
      { windowSeconds: 86400, max: 10 },
    ])
    if (!allowed) return NextResponse.json({ error: "Je hebt al meerdere aanvragen gedaan. Bel ons gerust, dan helpen we direct." }, { status: 429 })

    await connectDB()
    const created = await QuoteRequest.create({
      name,
      email,
      phone: text(data?.phone, 40),
      device: text(data?.device, 120),
      repair: text(data?.repair, 160),
      company: text(data?.company, 120),
      message: text(data?.message, 1500),
      ipHash: key,
    })

    // Melding aan de winkel; mislukt het mailen, dan blijft de aanvraag gewoon in het beheer staan.
    const to = shopAddress()
    if (to && isMailConfigured()) {
      try {
        await sendMail({
          to,
          replyTo: email,
          subject: `Nieuwe offerte-aanvraag van ${name}`,
          html: `<p>Er is een offerte aangevraagd via ${esc(siteConfig.name)}.</p>
<table cellpadding="4" style="font-family:Arial,sans-serif;font-size:14px">
<tr><td><b>Naam</b></td><td>${esc(created.name)}</td></tr>
<tr><td><b>E-mail</b></td><td>${esc(created.email)}</td></tr>
<tr><td><b>Telefoon</b></td><td>${esc(created.phone) || "—"}</td></tr>
<tr><td><b>Toestel</b></td><td>${esc(created.device) || "—"}</td></tr>
<tr><td><b>Reparatie</b></td><td>${esc(created.repair) || "—"}</td></tr>
<tr><td><b>Bedrijf / verzekering</b></td><td>${esc(created.company) || "—"}</td></tr>
<tr><td valign="top"><b>Bericht</b></td><td>${esc(created.message).replace(/\n/g, "<br>") || "—"}</td></tr>
</table>
<p>Maak de offerte in het beheer: /admin/offerte, tabblad Aanvragen.</p>`,
        })
      } catch (error) {
        console.error("Melding offerte-aanvraag mislukt:", describeMailError(error))
      }
    }
    return NextResponse.json({ ok: true }, { status: 201 })
  } catch (error) {
    console.error("Offerte-aanvraag opslaan mislukt:", error)
    return NextResponse.json({ error: "Versturen is mislukt. Probeer het later opnieuw of bel ons." }, { status: 500 })
  }
}
