"use client"

import { Children, useEffect, useLayoutEffect, useRef, useState } from "react"

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect

/**
 * Onthult een blok zodra het in beeld scrolt (fade + lichte slide). De server levert alles zichtbaar op (SEO, geen
 * JavaScript nodig); pas na het laden worden alleen blokken die ónder het scherm staan verborgen, dus above-the-fold
 * verandert niets en er is geen LCP-vertraging. Met "minder beweging" blijft alles gewoon zichtbaar.
 */
function useReveal() {
  const ref = useRef(null)
  const [hidden, setHidden] = useState(false)

  useIsoLayoutEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === "undefined") return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return // al in beeld: niets doen
    setHidden(true)
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setHidden(false)
          io.disconnect()
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return [ref, hidden]
}

/** Eén blok (bijvoorbeeld een hele sectie) komt in één keer binnen. */
export function Reveal({ children, className = "", delay = 0 }) {
  const [ref, hidden] = useReveal()
  return (
    <div ref={ref} data-reveal-hidden={hidden} className={`reveal-item ${className}`} style={delay ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </div>
  )
}

/** Rooster of lijst waarvan de kinderen in golven (`size` per golf) binnenkomen, met `step` ms tussen de golven. */
export function RevealWaves({ children, className = "", size = 3, step = 140 }) {
  const [ref, hidden] = useReveal()
  return (
    <div ref={ref} data-reveal-hidden={hidden} className={className}>
      {Children.toArray(children).map((child, i) => (
        <div key={i} className="reveal-item" style={{ transitionDelay: `${Math.floor(i / size) * step}ms` }}>
          {child}
        </div>
      ))}
    </div>
  )
}
