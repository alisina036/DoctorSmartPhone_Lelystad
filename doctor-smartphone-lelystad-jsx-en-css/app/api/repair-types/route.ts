import { NextRequest, NextResponse } from 'next/server'
import { getRepairTypes } from '@/lib/catalog'
import { hasDatabase } from "@/lib/database"
import { mockRepairTypes } from "@/lib/mock-data"

export async function GET(req: NextRequest) {
  if (!hasDatabase()) return NextResponse.json(mockRepairTypes)
  try {
    return NextResponse.json(await getRepairTypes())
  } catch (error) {
    console.error('Error fetching repair types:', error)
    return NextResponse.json({ error: 'Failed to fetch repair types' }, { status: 500 })
  }
}
