"use client"

import { useEffect, useRef, useState } from "react"

const FALLBACK = "/device-placeholder.svg"

/** Toestelfoto die nooit kapot oogt: ontbreekt of blokkeert de bron, dan verschijnt de lokale placeholder. */
export default function DeviceImage({ src, alt, className }) {
  const [failedSrc, setFailedSrc] = useState(null)
  const ref = useRef(null)
  const current = !src || failedSrc === src ? FALLBACK : src

  // Een fout vóór het laden van de pagina-scripts geeft geen onError meer.
  useEffect(() => {
    const image = ref.current
    if (image?.complete && image.naturalWidth === 0 && current !== FALLBACK) setFailedSrc(src)
  }, [src, current])

  return (
    <img
      ref={ref}
      src={current}
      alt={alt}
      className={className}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => current !== FALLBACK && setFailedSrc(src)}
    />
  )
}
