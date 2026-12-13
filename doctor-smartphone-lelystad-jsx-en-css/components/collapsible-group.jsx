"use client"

import { ChevronDown } from "lucide-react"

/** Uitklapbare balk met teller. De inhoud wordt pas opgebouwd als de balk open is. */
export default function CollapsibleGroup({ title, meta, open, onToggle, children }) {
  return (
    <div className={`rounded-xl border bg-white ${open ? "border-brand-light" : ""}`}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={`flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3.5 text-left hover:bg-brand-tint ${open ? "bg-brand-tint" : ""}`}
      >
        <span className="font-semibold">{title}</span>
        <span className="flex shrink-0 items-center gap-2 text-sm text-muted-foreground">
          {meta}
          <ChevronDown aria-hidden="true" className={`w-5 h-5 text-primary transition-transform ${open ? "rotate-180" : ""}`} />
        </span>
      </button>
      {open && <div className="border-t p-3 sm:p-4">{children}</div>}
    </div>
  )
}
