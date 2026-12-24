"use client"

// Korte overgangen voor de publieke site, met de Web Animations API (geen extra pakket).
// De inhoud staat altijd meteen klaar en is direct klikbaar; alleen het binnenkomen wordt verzacht.
// Met "minder beweging" gebeurt er niets.
import { useEffect, useLayoutEffect, useRef } from "react"

export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)"
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect
export const prefersStill = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

export function enter(element, { x = 0, y = 0, duration = 280 } = {}) {
  if (!element || prefersStill()) return
  element.animate([{ opacity: 0, transform: `translate(${x}px, ${y}px)` }, { opacity: 1, transform: "none" }], { duration, easing: EASE })
}

/** Laat een blok zacht binnenkomen zodra `key` verandert (niet bij de eerste keer). Er wordt niets opnieuw opgebouwd. */
export function useEnterOnChange(ref, key, options = { y: 8 }) {
  const previous = useRef(key)
  useIsoLayoutEffect(() => {
    if (previous.current === key) return
    previous.current = key
    enter(ref.current, options)
  }, [key])
}

/**
 * Wisselende stappen: nieuwe inhoud schuift in de richting van de navigatie binnen (`order` omhoog = vooruit)
 * en de hoogte groeit of krimpt mee, zodat de rest van de pagina niet verspringt.
 */
export function StepStage({ swapKey, heightKey = swapKey, order = 0, className = "", children }) {
  const outer = useRef(null)
  const inner = useRef(null)
  const height = useRef(0)
  const previous = useRef({ swapKey, order })

  useIsoLayoutEffect(() => {
    const before = previous.current
    previous.current = { swapKey, order }
    if (before.swapKey === swapKey) return
    const direction = Math.sign(order - before.order)
    enter(inner.current, direction ? { x: direction * 18 } : { y: 8 })
  }, [swapKey, order])

  useIsoLayoutEffect(() => {
    const box = outer.current
    // Loopt er nog een overgang, dan beginnen we bij de hoogte die nu in beeld staat.
    const running = box.getAnimations()
    const from = running.length ? box.getBoundingClientRect().height : height.current
    running.forEach((animation) => animation.cancel())
    const to = box.offsetHeight
    height.current = to
    if (!from || Math.abs(from - to) < 2 || prefersStill()) return
    box.animate(
      [
        { height: `${from}px`, overflow: "clip" },
        { height: `${to}px`, overflow: "clip" },
      ],
      { duration: 300, easing: EASE },
    )
  }, [heightKey])

  // Onthoud de actuele hoogte (openklappen, laden), zodat de volgende stap vanaf de juiste hoogte begint.
  useEffect(() => {
    const observer = new ResizeObserver(() => (height.current = outer.current.offsetHeight))
    observer.observe(inner.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={outer} className={className}>
      <div ref={inner} className="flow-root">
        {children}
      </div>
    </div>
  )
}

/** Schuivende markering achter de actieve tab. Zet hem in een `relative` tablist; de tabs zelf krijgen `relative`. */
export function SlidingPill({ activeKey, className = "" }) {
  const ref = useRef(null)
  const place = useRef(() => {})

  useIsoLayoutEffect(() => {
    const pill = ref.current
    const list = pill.parentElement
    place.current = () => {
      const tab = list.querySelector('[aria-selected="true"]')
      if (!tab) return
      Object.assign(pill.style, { width: `${tab.offsetWidth}px`, height: `${tab.offsetHeight}px`, transform: `translate(${tab.offsetLeft}px, ${tab.offsetTop}px)` })
    }
    place.current()
    // Pas na de eerste plaatsing laten glijden, anders schuift hij vanuit de hoek binnen.
    const frame = requestAnimationFrame(() => pill.setAttribute("data-ready", ""))
    const observer = new ResizeObserver(() => place.current())
    observer.observe(list)
    list.querySelectorAll('[role="tab"]').forEach((tab) => observer.observe(tab))
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  useIsoLayoutEffect(() => place.current(), [activeKey])

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none absolute left-0 top-0 data-ready:transition-[transform,width,height] data-ready:duration-300 motion-reduce:!transition-none ${className}`}
    />
  )
}
