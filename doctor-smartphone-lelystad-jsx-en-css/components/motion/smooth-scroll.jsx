"use client"

// Subtiele smooth scroll (Lenis), gekoppeld aan GSAP ScrollTrigger. Alleen op de publieke site (zie site-chrome.jsx).
import { useEffect } from "react"
import Lenis from "lenis"
import "lenis/dist/lenis.css"
import { gsap, ScrollTrigger } from "@/components/motion/gsap"

// Staat er een modal open (Radix zet dan data-scroll-locked op body), dan blijft Lenis overal van af.
const prevent = (node) => node === document.body && node.hasAttribute("data-scroll-locked")

let current = null

/** Scrolt een onderdeel in beeld, via Lenis als die draait; houdt rekening met scroll-margin-top. */
export function scrollToElement(element) {
  if (current) current.scrollTo(element)
  else element.scrollIntoView()
}

export default function SmoothScroll() {
  useEffect(() => {
    // Wie "minder beweging" aan heeft staan, krijgt gewoon de scroll van het systeem. Ook als dat later verandert.
    const mm = gsap.matchMedia()
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const lenis = new Lenis({
        lerp: 0.14, // vlot: de pagina volgt het wiel bijna direct
        allowNestedScroll: true, // mobiel menu, lijsten en vensters scrollen zelf
        stopInertiaOnNavigate: true,
        prevent,
      })
      current = lenis
      // Ankerlinks zelf afhandelen: anders springt de browser eerst zelf en glijdt Lenis daarna opnieuw.
      // scrollTo houdt rekening met scroll-margin-top.
      const onAnchor = (event) => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) return
        const link = event.target.closest?.('a[href^="#"]')
        const target = link && document.getElementById(link.getAttribute("href").slice(1))
        if (!target) return
        event.preventDefault()
        history.pushState(history.state, "", link.getAttribute("href"))
        // Focus verhuist mee, zodat toetsenbord en schermlezer verdergaan op de plek van bestemming.
        if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1")
        target.focus({ preventScroll: true })
        lenis.scrollTo(target)
      }
      document.addEventListener("click", onAnchor)
      const raf = (time) => lenis.raf(time * 1000)
      lenis.on("scroll", ScrollTrigger.update)
      gsap.ticker.add(raf)
      return () => {
        document.removeEventListener("click", onAnchor)
        gsap.ticker.remove(raf)
        lenis.destroy()
        current = null
      }
    })

    // Inhoud laadt later (kiezer, foto's): de startpunten van de onthullingen opnieuw berekenen.
    let timer
    const observer = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = setTimeout(() => ScrollTrigger.refresh(), 200)
    })
    observer.observe(document.body)

    return () => {
      clearTimeout(timer)
      observer.disconnect()
      mm.revert()
    }
  }, [])

  return null
}
