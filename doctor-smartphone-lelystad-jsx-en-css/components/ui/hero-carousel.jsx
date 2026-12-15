"use client"

import { useEffect, useState } from "react"
import { fetchBundle } from "@/lib/catalog-client"
import MotionCarousel from "./motion-carousel"

export default function HeroCarousel() {
  const [items, setItems] = useState([])

  useEffect(() => {
    // Laad carousel items van API
    const loadItems = async () => {
      try {
        const data = (await fetchBundle()).hero
        setItems(Array.isArray(data) && data.length > 0 ? data : [])
      } catch (e) {
        console.error("Failed to load carousel items:", e)
        setItems([])
      }
    }
    loadItems()
  }, [])

  return (
    <div className="flex w-full items-center justify-center">
      <MotionCarousel
        items={items}
        baseWidth={500}
        autoplay={true}
        autoplayDelay={4000}
        pauseOnHover={true}
        loop={true}
        round={true}
      />
    </div>
  )
}
