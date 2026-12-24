"use client"

import ClickSpark from "@/components/reactbits/ClickSpark"
import StarBorder from "@/components/reactbits/StarBorder"

/** Kleine vonkjes bij het klikken op een knop. Valt stil bij "minder beweging" (in het component zelf). */
export function Sparks({ children }) {
  return (
    <ClickSpark sparkColor="#3ca0de" sparkSize={9} sparkRadius={22} sparkCount={7} duration={380} style={{ width: "auto", height: "auto", display: "inline-block" }}>
      {children}
    </ClickSpark>
  )
}

/** De belangrijkste knop van de pagina, met een rustig lichtje langs de rand. */
export function MainCta({ href, children }) {
  return (
    <Sparks>
      <StarBorder
        as="a"
        href={href}
        color="#bfe3fa"
        backgroundColor="var(--primary)"
        textColor="var(--primary-foreground)"
        borderColor="var(--primary-dark)"
        duration={7}
        glow={0.35}
        radius={8}
        className="!px-6 !py-3.5 !text-lg !font-bold"
      >
        {children}
      </StarBorder>
    </Sparks>
  )
}
