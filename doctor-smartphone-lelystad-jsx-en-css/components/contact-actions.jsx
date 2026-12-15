import { MessageCircle, Phone } from "lucide-react"
import { siteConfig, telHref, whatsappLink } from "@/config/siteConfig"

/** Bel- en WhatsApp-knop voor prijzen "op aanvraag". `message` wordt als WhatsApp-tekst voorgevuld. */
export default function ContactActions({ message, compact = false, className = "" }) {
  const base = compact ? "px-3 py-1.5 text-xs" : "px-4 py-2.5 text-sm"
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
    </div>
  )
}
