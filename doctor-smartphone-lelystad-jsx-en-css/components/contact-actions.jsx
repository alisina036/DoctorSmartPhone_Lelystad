"use client"

import { MessageCircle, Phone } from "lucide-react"
import { siteConfig, telHref, whatsappLink } from "@/config/siteConfig"
import QuoteRequestDialog from "@/components/quote-request-dialog"

/**
 * Bel-, WhatsApp- en offerteknop voor prijzen "op aanvraag". `message` wordt als WhatsApp-tekst voorgevuld;
 * met `quote` ({ device, repair }) staat ook de knop "Offerte" erbij, met die gegevens al ingevuld.
 */
export default function ContactActions({ message, compact = false, className = "", quote = null }) {
  const base = compact ? "min-h-11 px-3 py-2 text-sm" : "min-h-11 px-4 py-2.5 text-base"
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      <a
        href={telHref}
        className={`inline-flex items-center gap-1.5 rounded-lg bg-primary font-semibold text-primary-foreground hover:bg-primary-dark ${base}`}
      >
        <Phone aria-hidden="true" className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
        {compact ? "Bel" : `Bel ${siteConfig.phone.display}`}
      </a>
      <a
        href={whatsappLink(message)}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center gap-1.5 rounded-lg border border-primary bg-white font-semibold text-primary hover:bg-brand-tint ${base}`}
      >
        <MessageCircle aria-hidden="true" className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
        WhatsApp
      </a>
      {quote && <QuoteRequestDialog device={quote.device} repair={quote.repair} compact={compact} />}
    </div>
  )
}
