import { siteConfig, fullAddress, hasAddress, filledOpeningHours, isFilled } from "@/config/siteConfig"
import { euro } from "@/lib/quote"

const stamp = (d) => new Date(d || Date.now()).toLocaleString("nl-NL", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })

/** Innamebon voor op papier: wit, met het logo voor lichte achtergronden. Bevat bewust nooit de pincode. */
export default function RepairTicketSlip({ ticket }) {
  const { customer = {}, device = {}, repairs = [] } = ticket
  const unknownPrice = ticket.amount === null || ticket.amount === undefined
  return (
    <article className="mx-auto w-full max-w-2xl bg-white p-8 text-[13px] leading-relaxed text-[#121214]" style={{ fontFamily: "Arial, Helvetica, sans-serif" }}>
      <header className="flex items-start justify-between gap-6 border-b-2 pb-4" style={{ borderColor: siteConfig.colors.secondary }}>
        <img src={siteConfig.logo.srcOnLight} alt={siteConfig.name} width={siteConfig.logo.widthOnLight} height={siteConfig.logo.heightOnLight} className="h-12 w-auto" />
        <div className="text-right text-xs text-[#5B5B63]">
          <p className="font-semibold text-[#121214]">{siteConfig.name}</p>
          {hasAddress && <p>{fullAddress}</p>}
          {isFilled(siteConfig.phone?.display) && <p>{siteConfig.phone.display}</p>}
        </div>
      </header>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Innamebewijs reparatie</h1>
          <p className="text-lg font-semibold tracking-wide">{ticket.number}</p>
        </div>
        <p className="text-xs text-[#5B5B63]">Ingenomen op {stamp(ticket.createdAt)}</p>
      </div>

      <section className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg bg-[#F5F5F6] p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[#5B5B63]">Klant</p>
          <p className="font-semibold">{customer.name || "—"}</p>
          {customer.phone && <p>{customer.phone}</p>}
          {customer.email && <p>{customer.email}</p>}
        </div>
        <div className="rounded-lg bg-[#F5F5F6] p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[#5B5B63]">Toestel</p>
          <p className="font-semibold">{device.name || "—"}</p>
          {ticket.imei && <p>IMEI / serienummer: {ticket.imei}</p>}
        </div>
      </section>

      <section className="mt-5">
        <p className="text-xs font-bold uppercase tracking-wide text-[#5B5B63]">Reparatie</p>
        {repairs.length > 0 ? (
          <ul className="mt-1 divide-y">
            {repairs.map((r, i) => (
              <li key={i} className="flex justify-between gap-4 py-1.5">
                <span>{r.name}{r.quality ? ` (${r.quality})` : ""}</span>
                {r.price !== null && r.price !== undefined && <span className="whitespace-nowrap">{euro(r.price)}</span>}
              </li>
            ))}
          </ul>
        ) : null}
        {ticket.description && <p className="mt-1 whitespace-pre-line">{ticket.description}</p>}
        {ticket.notes && (
          <p className="mt-3 rounded-lg border border-dashed border-[#C9C9C9] p-3 text-xs">
            <strong>Staat bij inname:</strong> <span className="whitespace-pre-line">{ticket.notes}</span>
          </p>
        )}
      </section>

      <p className="mt-5 flex items-baseline justify-between border-t-2 border-[#121214] pt-3 text-base font-bold">
        <span>Afgesproken prijs (incl. BTW)</span>
        <span>{unknownPrice ? "Nader te bepalen" : euro(ticket.amount)}</span>
      </p>

      <section className="mt-6 grid gap-6 sm:grid-cols-2">
        <div>
          <p className="mb-8 text-xs text-[#5B5B63]">Handtekening klant</p>
          <div className="border-b border-[#121214]" />
        </div>
        <div className="text-xs text-[#5B5B63]">
          <p className="font-semibold text-[#121214]">Bewaar dit bewijs</p>
          <p>Neem dit nummer mee als u uw toestel komt ophalen. U ontvangt een e-mail zodra het klaarligt.</p>
        </div>
      </section>

      {filledOpeningHours.length > 0 && (
        <footer className="mt-6 border-t pt-3 text-[11px] text-[#5B5B63]">
          <p className="font-semibold text-[#121214]">Openingstijden</p>
          <p>{filledOpeningHours.map((h) => `${h.day.slice(0, 2)} ${h.hours}`).join(" · ")}</p>
        </footer>
      )}
    </article>
  )
}
