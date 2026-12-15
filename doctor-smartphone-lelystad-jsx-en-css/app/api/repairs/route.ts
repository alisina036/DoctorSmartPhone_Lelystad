import { NextRequest, NextResponse } from 'next/server'
import { revalidateTag } from 'next/cache'
import { CATALOG_TAG, getDeviceRepairs } from '@/lib/catalog'
import connectDB from '@/lib/mongodb'
import { Repair } from '@/lib/models/Repair'
import { hasDatabase, demoWriteResponse } from "@/lib/database"
import { catalogCacheHeaders } from "@/lib/http-cache"
import { mockRepairs } from "@/lib/mock-data"

export async function GET(req: NextRequest) {
  if (!hasDatabase()) return NextResponse.json(mockRepairs)
  try {
    const deviceId = new URL(req.url).searchParams.get('deviceId')
    // Alle prijsregels in één keer is enkele MB's; vraag ze per toestel op.
    if (!deviceId) return NextResponse.json({ error: 'deviceId is verplicht' }, { status: 400 })

    const repairs = await getDeviceRepairs(deviceId)
    return NextResponse.json(repairs, { headers: catalogCacheHeaders(req) })
  } catch (error) {
    console.error('Error fetching repairs:', error)
    return NextResponse.json({ error: 'Failed to fetch repairs' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  if (!hasDatabase()) return demoWriteResponse()
  try {
    await connectDB()
    const data = await request.json()
    const repair = await Repair.create(data)
    revalidateTag(CATALOG_TAG, { expire: 0 })
    return NextResponse.json(repair, { status: 201 })
  } catch (error) {
    console.error('Error creating repair:', error)
    return NextResponse.json({ error: 'Failed to create repair' }, { status: 500 })
  }
}
