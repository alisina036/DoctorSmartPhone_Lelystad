import { NextResponse } from "next/server"
import { getCatalogBundle } from "@/lib/catalog"
import { catalogCacheHeaders } from "@/lib/http-cache"
import { hasDatabase } from "@/lib/database"
import { mockBrands, mockDevices, mockRepairTypes, mockCarouselItems } from "@/lib/mock-data"

// Merken, toestellen, reparatiesoorten en hero-slides in één antwoord (voor menu, reparatiekiezer en hero).
export async function GET(request) {
  const headers = catalogCacheHeaders(request)
  if (!hasDatabase()) {
    return NextResponse.json({ brands: mockBrands, devices: mockDevices, repairTypes: mockRepairTypes, hero: mockCarouselItems }, { headers })
  }
  try {
    return NextResponse.json(await getCatalogBundle(), { headers })
  } catch (error) {
    console.error("Error fetching catalog:", error)
    return NextResponse.json({ error: "Failed to fetch catalog" }, { status: 500 })
  }
}
