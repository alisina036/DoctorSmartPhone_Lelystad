import { NextResponse } from "next/server"

/**
 * Zolang MONGODB_URI niet is ingevuld draait de site in demo-modus met mock-data (lib/mock-data.js).
 * Zet MONGODB_URI in .env.local en herstart: alles gebruikt dan weer MongoDB.
 */
export function hasDatabase() {
  return Boolean(process.env.MONGODB_URI?.trim())
}

export const DEMO_MESSAGE = "Demo-modus: er is nog geen database gekoppeld, wijzigingen worden niet opgeslagen."

export function demoWriteResponse() {
  return NextResponse.json({ error: DEMO_MESSAGE, demo: true }, { status: 503 })
}
