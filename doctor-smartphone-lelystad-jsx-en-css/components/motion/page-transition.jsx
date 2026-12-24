"use client"

// Zachte overgang tussen publieke pagina's: korte fade met een heel kleine stijging.
// Niet bij het eerste laden (dan is er niets om vanaf te wisselen, en zo flitst er niets).
import { useEffect, useRef } from "react"
import { enter, useEnterOnChange } from "@/components/motion/transitions"

export default function PageMain({ path, className, children }) {
  const ref = useRef(null)
  useEnterOnChange(ref, path, { y: 10, duration: 300 })

  // Verschijnt eerst een laadscherm, dan komt ook de echte pagina daarna zacht binnen.
  useEffect(() => {
    const main = ref.current
    let loading = !!main.querySelector("[data-page-skeleton]")
    const observer = new MutationObserver(() => {
      const now = !!main.querySelector("[data-page-skeleton]")
      if (loading && !now) enter(main, { y: 6, duration: 250 })
      loading = now
    })
    observer.observe(main, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [])

  return (
    <main ref={ref} className={className}>
      {children}
    </main>
  )
}
