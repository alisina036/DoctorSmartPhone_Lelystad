import { NextRequest, NextResponse } from 'next/server'
import { revalidateTag } from 'next/cache'
import { CATALOG_TAG, getDevices } from '@/lib/catalog'
import connectDB from '@/lib/mongodb'
import { Device } from '@/lib/models/Device'
import { hasDatabase, demoWriteResponse } from "@/lib/database"
import { catalogCacheHeaders } from "@/lib/http-cache"
import { mockDevices } from "@/lib/mock-data"

export async function GET(req: NextRequest) {
  if (!hasDatabase()) return NextResponse.json(mockDevices)
  try {
    const { searchParams } = new URL(req.url)
    const brandId = searchParams.get('brandId')
    const type = searchParams.get('type')

    const devices = (await getDevices()).filter(
      (d: any) => (!brandId || d.brandId === brandId) && (!type || d.type === type),
    )
    return NextResponse.json(devices, { headers: catalogCacheHeaders(req) })
  } catch (error) {
    console.error('Error fetching devices:', error)
    return NextResponse.json({ error: 'Failed to fetch devices' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  if (!hasDatabase()) return demoWriteResponse()
  try {
    await connectDB()
    const data = await request.json()
    const device = await Device.create(data)
    revalidateTag(CATALOG_TAG, { expire: 0 })
    return NextResponse.json(device, { status: 201 })
  } catch (error) {
    console.error('Error creating device:', error)
    return NextResponse.json({ error: 'Failed to create device' }, { status: 500 })
  }
}
