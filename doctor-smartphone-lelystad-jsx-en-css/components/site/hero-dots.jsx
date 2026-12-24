"use client"

import dynamic from "next/dynamic"

// Rustig, stilstaand stippenpatroon. Pas in de browser geladen; zonder JavaScript of WebGL is de hero gewoon effen.
const DotGrid = dynamic(() => import("@/components/reactbits/DotGrid"), { ssr: false })

export default function HeroDots() {
  return (
    // Alleen aan de kant van de telefoon (op mobiel onderaan), dus niet achter de kop en de knoppen.
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(to_bottom,transparent_55%,#000_80%)] md:[mask-image:linear-gradient(to_right,transparent_50%,#000_75%)]"
    >
      <DotGrid dotSize={3} gap={22} baseColor="#3ca0de" activeColor="#3ca0de" opacity={0.22} mouseInteraction={false} clickShock={false} intro={false} />
    </div>
  )
}
