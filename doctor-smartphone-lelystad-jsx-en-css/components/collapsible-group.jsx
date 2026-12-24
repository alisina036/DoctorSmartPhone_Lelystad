"use client"

import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { ChevronDown } from "lucide-react"
import { EASE, prefersStill } from "@/components/motion/transitions"

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect

/** Uitklapbare balk met teller. De inhoud wordt pas opgebouwd als de balk open is (en blijft staan tot hij dicht is). */
export default function CollapsibleGroup({ title, meta, open, onToggle, children }) {
  const [rendered, setRendered] = useState(open)
  if (open && !rendered) setRendered(true)
  const panel = useRef(null)
  const wasOpen = useRef(open)

  useIsoLayoutEffect(() => {
    if (wasOpen.current === open) return
    wasOpen.current = open
    const el = panel.current
    if (!el) return
    // Tijdens het dichtklappen niet meer aanklikbaar of bereikbaar met Tab.
    el.inert = !open
    const from = el.getAnimations().length ? el.getBoundingClientRect().height : open ? 0 : el.offsetHeight
    el.getAnimations().forEach((animation) => animation.cancel())
    // In het admin-paneel klapt alles gewoon direct open en dicht.
    if (prefersStill() || window.location.pathname.startsWith("/admin")) {
      if (!open) setRendered(false)
      return
    }
    const animation = el.animate(
      [
        { height: `${from}px`, opacity: open ? 0 : 1, overflow: "clip" },
        { height: open ? `${el.offsetHeight}px` : "0px", opacity: open ? 1 : 0, overflow: "clip" },
      ],
      { duration: 280, easing: EASE, fill: open ? "none" : "forwards" },
    )
    if (!open) animation.onfinish = () => setRendered(false)
  }, [open])

  return (
    <div className={`rounded-xl border bg-white transition-colors ${open ? "border-brand-light" : ""}`}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3.5 text-left transition-colors hover:bg-brand-tint ${open ? "bg-brand-tint" : ""}`}
      >
        <span className="font-semibold">{title}</span>
        <span className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
          {meta}
          <ChevronDown aria-hidden="true" className={`w-5 h-5 text-primary transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
        </span>
      </button>
      {rendered && (
        <div ref={panel}>
          <div className="border-t p-3 sm:p-4">{children}</div>
        </div>
      )}
    </div>
  )
}
