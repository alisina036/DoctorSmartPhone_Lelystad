"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ChevronRight, ShieldCheck, Store, Wrench } from "lucide-react"
import BrandLogo from "@/components/brand-logo"
import { siteConfig } from "@/config/siteConfig"
import { fetchBundle } from "@/lib/catalog-client"

const SLIDE_MS = 4500
const BRANDS = ["apple", "samsung", "google", "xiaomi", "oppo", "oneplus"]
const REPAIRS = [
  ["Scherm vervangen", 1],
  ["Batterij vervangen", 4],
  ["Oplaadpoort", 5],
]

// Ruimte boven voor de camera, onder voor de puntjes.
const SCREEN = "flex h-full w-full flex-col px-2 pb-7 pt-9 md:px-2.5"
const BUTTON = "mt-auto rounded-xl py-1.5 text-center text-xs font-semibold md:py-2"

function Step({ number, title, children }) {
  return (
    <div className="rounded-xl border border-border bg-card p-2 md:p-2.5">
      <p className="mb-1 flex items-center gap-1.5 text-[0.65rem] font-semibold md:mb-1.5 md:text-xs">
        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#3ca0de] text-[0.55rem] text-white">
          {number}
        </span>
        {title}
      </p>
      {children}
    </div>
  )
}

function StepsSlide() {
  return (
    <a href="#reparatie-kiezer" className={`${SCREEN} gap-1.5 bg-muted text-left text-foreground md:gap-2`}>
      <Step number="1" title="Kies uw merk">
        <div className="grid grid-cols-3 gap-1">
          {BRANDS.map((id) => (
            <span key={id} className="flex h-6 items-center justify-center rounded-md bg-muted md:h-8">
              <BrandLogo brand={{ id }} className="h-3 w-10 md:h-3.5 md:w-12" />
            </span>
          ))}
        </div>
      </Step>

      <Step number="2" title="Kies uw toestel">
        <p className="flex items-center justify-between rounded-md bg-muted px-2 py-1 text-[0.65rem] md:text-xs">
          iPhone 17 Pro <ChevronRight className="h-3 w-3" />
        </p>
      </Step>

      <Step number="3" title="Kies uw reparatie">
        <ul className="space-y-1">
          {REPAIRS.map(([name, icon]) => (
            <li key={name} className="flex items-center gap-2 rounded-md bg-muted px-1.5 py-0.5 text-[0.65rem] md:py-1 md:text-xs">
              <img src={`/reparatie-icons/${icon}.svg`} alt="" className="h-5 w-5 rounded dark:bg-[#fff] md:h-6 md:w-6" />
              {name}
            </li>
          ))}
        </ul>
      </Step>

      <span className={`${BUTTON} bg-[#3ca0de] text-white`}>Bekijk uw prijs</span>
    </a>
  )
}

function ActionSlide() {
  return (
    <Link href="/contact" className={`${SCREEN} items-center bg-gradient-to-b from-[#3ca0de] to-[#2d8bc7] text-center text-white`}>
      <div className="my-auto flex flex-col items-center gap-3 px-2">
        <ShieldCheck className="h-14 w-14" aria-hidden="true" />
        <p className="text-2xl font-bold leading-tight">Gratis diagnose</p>
        <p className="text-sm font-semibold">{siteConfig.warrantyMonths} maanden garantie</p>
        <p className="flex items-center gap-1.5 text-xs">
          <Wrench className="h-3.5 w-3.5" aria-hidden="true" /> Vaak binnen 1 uur klaar
        </p>
      </div>
      <span className={`${BUTTON} w-full bg-[#fff] text-[#2d8bc7]`}>Afspraak Maken</span>
    </Link>
  )
}

function ShowcaseSlide() {
  return (
    <Link href="/vitrine" className={`${SCREEN} items-center bg-muted text-center text-foreground`}>
      <div className="my-auto flex flex-col items-center gap-3 px-2">
        <Store className="h-14 w-14 text-[#3ca0de]" aria-hidden="true" />
        <p className="text-2xl font-bold leading-tight">Onze vitrine</p>
        <p className="text-sm text-muted-foreground">Bekijk wat er nu in de winkel te koop is.</p>
      </div>
      <span className={`${BUTTON} w-full bg-[#3ca0de] text-white`}>Naar de vitrine</span>
    </Link>
  )
}

/** Foto uit /admin/carousel: altijd helemaal zichtbaar, met een vervaagde kopie als achtergrond. */
function PhotoSlide({ item, onError }) {
  return (
    <Link href="/vitrine" className="relative block h-full w-full bg-muted">
      <img src={item.imageUrl} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover blur-xl" />
      <img src={item.imageUrl} alt={item.title || "Actie in de winkel"} onError={onError} className="relative h-full w-full object-contain" />
      {item.title && (
        <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-4 pb-8 pt-10 text-center text-sm font-semibold text-white">
          {item.title}
        </span>
      )}
    </Link>
  )
}

/** Automatische reclame- en actieslides in het telefoonscherm van de hero. */
export default function HeroPhonePreview() {
  const [photos, setPhotos] = useState([])
  const [index, setIndex] = useState(0)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    let active = true
    fetchBundle()
      .then((bundle) => bundle.hero)
      .then((data) => {
        if (active && Array.isArray(data)) {
          setPhotos(data.filter((item) => item?.imageUrl))
          setIndex(0)
        }
      })
      .catch(() => {}) // Zonder foto's blijven de vaste slides staan.
    return () => {
      active = false
    }
  }, [])

  // Eigen foto's eerst; de vaste slides draaien altijd mee.
  const slides = [
    ...photos.map((item) => ({
      key: item._id || item.imageUrl,
      label: item.title || "Actie",
      content: <PhotoSlide item={item} onError={() => setPhotos((list) => list.filter((p) => p !== item))} />,
    })),
    { key: "steps", label: "Reparatie in 3 stappen", content: <StepsSlide /> },
    { key: "action", label: "Gratis diagnose en garantie", content: <ActionSlide /> },
    { key: "showcase", label: "Vitrine", content: <ShowcaseSlide /> },
  ]
  const current = index % slides.length
  const paused = hovered || focused

  // Een nieuwe timer per slide, dus na handmatig klikken telt de volle tijd opnieuw.
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const timer = setTimeout(() => setIndex((current + 1) % slides.length), SLIDE_MS)
    return () => clearTimeout(timer)
  }, [current, paused, slides.length])

  return (
    <div
      className="relative h-full w-full"
      role="region"
      aria-roledescription="carrousel"
      aria-label="Acties en reparaties"
      onPointerEnter={(event) => event.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      // Alleen toetsenbordfocus pauzeert; na een tik op een puntje loopt de carrousel door.
      onFocus={(event) => setFocused(event.target.matches(":focus-visible"))}
      onBlur={() => setFocused(false)}
    >
      {slides.map((slide, i) => (
        <div
          key={slide.key}
          aria-hidden={i !== current}
          data-slide={slide.key}
          className={`absolute inset-0 transition-[opacity,visibility] duration-700 motion-reduce:transition-none ${
            i === current ? "visible opacity-100" : "invisible opacity-0"
          }`}
        >
          {slide.content}
        </div>
      ))}

      <div className="absolute bottom-1 left-1/2 z-10 flex -translate-x-1/2 rounded-full bg-black/45 px-1">
        {slides.map((slide, i) => (
          <button
            key={slide.key}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Toon slide ${i + 1}: ${slide.label}`}
            aria-current={i === current}
            className="flex h-5 min-w-4 items-center justify-center px-0.5"
          >
            <span className={`h-1.5 rounded-full bg-[#fff] transition-all ${i === current ? "w-4" : "w-1.5 opacity-60"}`} />
          </button>
        ))}
      </div>
    </div>
  )
}
