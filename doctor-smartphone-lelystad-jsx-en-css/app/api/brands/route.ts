import { NextResponse } from 'next/server'
import { revalidateTag } from 'next/cache'
import { CATALOG_TAG, getBrands } from '@/lib/catalog'
import connectDB from '@/lib/mongodb'
import { Brand } from '@/lib/models/Brand'
import { hasDatabase, demoWriteResponse } from "@/lib/database"
import { catalogCacheHeaders } from "@/lib/http-cache"
import { mockBrands } from "@/lib/mock-data"

export async function GET(req: Request) {
  if (!hasDatabase()) return NextResponse.json(mockBrands)
  try {
    return NextResponse.json(await getBrands(), { headers: catalogCacheHeaders(req) })
  } catch (error) {
    console.error('Error fetching brands:', error)
    return NextResponse.json({ error: 'Failed to fetch brands' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  if (!hasDatabase()) return demoWriteResponse()
  try {
    await connectDB()
    const data = await request.json()
    const brand = await Brand.create(data)
    revalidateTag(CATALOG_TAG, { expire: 0 })
    return NextResponse.json(brand, { status: 201 })
  } catch (error) {
    console.error('Error creating brand:', error)
    return NextResponse.json({ error: 'Failed to create brand' }, { status: 500 })
  }
}
