export const dynamic = "force-dynamic"

import { NextResponse } from "next/server"
import connectDB from "@/lib/mongodb"
import { Appointment } from "@/lib/models/Appointment"
import { QuoteRequest } from "@/lib/models/QuoteRequest"
import { StockAlert } from "@/lib/models/Inventory"
import { hasDatabase } from "@/lib/database"
import { getModuleFlags } from "@/lib/modules"
import { getAdminSessionCookieName, verifyAdminSessionToken } from "@/lib/admin-session"

const DAYS = 30
const PER_SOURCE = 15
const text = (v, max = 90) => String(v ?? "").trim().slice(0, max)
const dateNl = (d) => new Date(d).toLocaleDateString("nl-NL", { day: "numeric", month: "short", timeZone: "Europe/Amsterdam" })

/**
 * Meldingen voor de admin-bel in de navbar, uit bestaande gegevens (geen eigen collectie):
 * nieuwe afspraken en contactaanvragen, nieuwe offerte-aanvragen en openstaande voorraadwaarschuwingen.
 * "Gelezen" houdt de browser van de beheerder zelf bij; hier wordt niets opgeslagen of gewijzigd.
 * Alleen voor ingelogde beheerders (de proxy controleert dat ook; dit is een tweede slot).
 */
export async function GET(request) {
  if (!verifyAdminSessionToken(request.cookies.get(getAdminSessionCookieName())?.value)) {
    return NextResponse.json({ error: "Niet ingelogd." }, { status: 401, headers: { "Cache-Control": "no-store" } })
  }
  const headers = { "Cache-Control": "no-store" }
  if (!hasDatabase()) return NextResponse.json({ items: [] }, { headers })

  try {
    await connectDB()
    const since = new Date(Date.now() - DAYS * 86400000)
    const flags = await getModuleFlags() // uitgeschakelde modules: geen query
    const [appointments, requests, alerts] = await Promise.all([
      flags.afspraken === false ? [] : Appointment.find({ deletedAt: null, createdAt: { $gte: since } })
        .sort({ createdAt: -1 })
        .limit(PER_SOURCE)
        .select("naam apparaat appointmentDate createdAt")
        .lean(),
      flags.offerte === false ? [] : QuoteRequest.find({ status: "nieuw" }).sort({ createdAt: -1 }).limit(PER_SOURCE).select("name device repair createdAt").lean(),
      flags.voorraad === false ? [] : StockAlert.find({ isResolved: false }).sort({ createdAt: -1 }).limit(PER_SOURCE).populate({ path: "productId", select: "name" }).lean(),
    ])

    const items = [
      ...appointments.map((a) => ({
        id: `afspraak:${a._id}`,
        type: "afspraak",
        title: text(a.naam, 60) || "Nieuwe afspraak",
        summary: `${text(a.apparaat, 60)} · afspraak op ${dateNl(a.appointmentDate)}`,
        at: a.createdAt,
        href: "/admin/afspraken",
      })),
      ...requests.map((r) => ({
        id: `offerte:${r._id}`,
        type: "offerte",
        title: text(r.name, 60) || "Offerte-aanvraag",
        summary: [text(r.device, 50), text(r.repair, 50)].filter(Boolean).join(" · ") || "Nieuwe offerte-aanvraag",
        at: r.createdAt,
        href: "/admin/offerte",
      })),
      ...alerts.map((s) => ({
        id: `voorraad:${s._id}`,
        type: "voorraad",
        title: text(s.productId?.name, 60) || "Voorraadwaarschuwing",
        summary: s.alertType === "out_of_stock" ? "Uitverkocht" : `Bijna op: nog ${s.currentStock} (minimum ${s.minStock})`,
        at: s.createdAt,
        href: "/admin/alerts",
      })),
    ]
      .sort((a, b) => new Date(b.at) - new Date(a.at))
      .slice(0, 40)

    return NextResponse.json({ items }, { headers })
  } catch (error) {
    console.error("Meldingen ophalen mislukt:", error?.message)
    return NextResponse.json({ error: "Meldingen konden niet worden geladen." }, { status: 500, headers })
  }
}
