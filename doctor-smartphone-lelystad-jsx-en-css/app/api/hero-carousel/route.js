import { NextResponse } from "next/server"
import { revalidateTag } from "next/cache"
import { CATALOG_TAG, getHeroItems } from "@/lib/catalog"
import { catalogCacheHeaders } from "@/lib/http-cache"
import { nanoid } from "nanoid"
import connectDB from "@/lib/mongodb"
import { HeroCarousel } from "@/lib/models/HeroCarousel"
import { deleteCloudinaryImageByUrl } from "@/lib/cloudinary"
import { hasDatabase, demoWriteResponse } from "@/lib/database"
import { mockCarouselItems } from "@/lib/mock-data"

// GET - Haal alle carousel items op
export async function GET(request) {
  const headers = catalogCacheHeaders(request)
  if (!hasDatabase()) return NextResponse.json(mockCarouselItems, { headers })
  try {
    return NextResponse.json(await getHeroItems(), { headers })
  } catch (error) {
    console.error("Error fetching hero carousel items:", error)
    return NextResponse.json({ error: "Failed to fetch items" }, { status: 500 })
  }
}

// POST - Voeg nieuw carousel item toe
export async function POST(request) {
  if (!hasDatabase()) return demoWriteResponse()
  try {
    await connectDB()
    const body = await request.json()
    
    const newItem = await HeroCarousel.create({
      imageUrl: body.imageUrl,
      title: body.title || "",
      order: body.order || 0,
      isActive: body.isActive !== false,
    })

    revalidateTag(CATALOG_TAG, { expire: 0 })
    return NextResponse.json(newItem, { status: 201 })
  } catch (error) {
    console.error("Error creating hero carousel item:", error)
    return NextResponse.json({ error: "Failed to create item" }, { status: 500 })
  }
}

// PUT - Update carousel item
export async function PUT(request) {
  if (!hasDatabase()) return demoWriteResponse()
  try {
    await connectDB()
    const body = await request.json()
    const { _id, ...updates } = body

    const updated = await HeroCarousel.findByIdAndUpdate(
      _id,
      updates,
      { new: true, runValidators: true }
    )

    if (!updated) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 })
    }

    revalidateTag(CATALOG_TAG, { expire: 0 })
    return NextResponse.json(updated)
  } catch (error) {
    console.error("Error updating hero carousel item:", error)
    return NextResponse.json({ error: "Failed to update item" }, { status: 500 })
  }
}

// DELETE - Verwijder carousel item
export async function DELETE(request) {
  if (!hasDatabase()) return demoWriteResponse()
  try {
    await connectDB()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "ID required" }, { status: 400 })
    }

    const deleted = await HeroCarousel.findByIdAndDelete(id)

    if (!deleted) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 })
    }

    const imageUrl = String(deleted?.imageUrl || "").trim()
    if (imageUrl) {
      const stillUsed = await HeroCarousel.exists({ _id: { $ne: deleted._id }, imageUrl })
      if (!stillUsed) {
        try {
          await deleteCloudinaryImageByUrl(imageUrl)
        } catch (e) {
          // Ignore cloudinary delete errors
        }
      }
    }

    revalidateTag(CATALOG_TAG, { expire: 0 })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting hero carousel item:", error)
    return NextResponse.json({ error: "Failed to delete item" }, { status: 500 })
  }
}
