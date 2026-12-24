"use client"

import { useEffect, useLayoutEffect, useRef } from "react"
import { gsap } from "@/components/motion/gsap"

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect

/**
 * Rustige onthulling met GSAP ScrollTrigger (korte fade, kleine verschuiving, altijd maar één keer).
 * De server levert alles zichtbaar op; alleen blokken die bij het laden ónder het scherm staan doen mee, dus niets
 * bovenin wacht op een animatie. Met "minder beweging" gebeurt er niets.
 */
function useReveal(pick) {
  const ref = useRef(null)

  useIsoLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const mm = gsap.matchMedia()
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return
      gsap.from(pick(el), {
        opacity: 0,
        y: 12,
        duration: 0.33,
        stagger: 0.03, // vijf kaarten zijn samen binnen 0,45 s klaar
        ease: "power1.out",
        clearProps: "opacity,transform",
        scrollTrigger: { trigger: el, start: "top 92%", once: true },
      })
    })
    return () => mm.revert()
  }, [])

  return ref
}

/** Eén blok komt in één keer binnen. */
export function Reveal({ children, className = "" }) {
  const ref = useReveal((el) => el)
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}

/** Rooster waarvan de kinderen vlak na elkaar binnenkomen. */
export function RevealGroup({ children, className = "" }) {
  const ref = useReveal((el) => el.children)
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  )
}
