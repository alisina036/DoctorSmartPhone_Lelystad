"use client"

import { useEffect, useRef, useState } from "react"
import CountUp from "@/components/reactbits/CountUp"

/**
 * Telt een kort getal op, maar alleen als het bij het laden onder het scherm staat. De server (en wie "minder
 * beweging" aan heeft) ziet meteen het echte getal; er staat dus nooit een verkeerde garantietermijn.
 */
export default function CountBadge({ value }) {
  const ref = useRef(null)
  const [animate, setAnimate] = useState(false)

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    if (ref.current.getBoundingClientRect().top > window.innerHeight) setAnimate(true)
  }, [])

  return (
    <span ref={ref}>
      {animate ? (
        <>
          {/* Schermlezers horen altijd de echte termijn, niet de tussenstand van de teller. */}
          <span className="sr-only">{value}</span>
          <span aria-hidden="true">
            <CountUp from={1} to={value} duration={0.8} />
          </span>
        </>
      ) : (
        value
      )}
    </span>
  )
}
