"use client"

import { HelpCircle } from "lucide-react"
import WarmTooltip from "@/components/reactbits/WarmTooltip"

/** Korte uitleg achter een vraagteken: aanwijzen, tikken of met Tab erheen. */
export default function TermHelp({ label, children }) {
  return (
    <WarmTooltip content={<span className="block max-w-64 text-left">{children}</span>} surfaceColor="#0f172a" inkColor="#ffffff" side="top">
      <button type="button" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-primary hover:underline">
        <HelpCircle className="h-4 w-4" aria-hidden="true" />
        {label}
      </button>
    </WarmTooltip>
  )
}
