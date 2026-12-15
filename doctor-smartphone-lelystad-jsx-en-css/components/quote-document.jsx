import { siteConfig, fullAddress, warrantySummary, isFilled, hasAddress, siteDomain } from "@/config/siteConfig"
import { euro, lineWarranty } from "@/lib/quote"

const date = (d) => (d ? new Date(d).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" }) : "")

/** De offerte zoals hij op papier of als PDF komt. Altijd wit, met het logo voor lichte achtergronden. */
export default function QuoteDocument({ quote }) {
  const { customer = {}, lines = [] } = quote
  return (
    <article className="mx-auto w-full max-w-3xl bg-white p-8 text-[13px] leading-relaxed text-[#121214]" style={{ fontFamily: "Arial, Helvetica, sans-serif" }}>
      <header className="flex items-start justify-between gap-6 border-b-2 pb-5" style={{ borderColor: siteConfig.colors.secondary }}>
        <img src={siteConfig.logo.srcOnLight} alt={siteConfig.name} width={siteConfig.logo.widthOnLight} height={siteConfig.logo.heightOnLight} className="h-14 w-auto" />
        <div className="text-right text-xs text-[#5B5B63]">
          <p className="font-semibold text-[#121214]">{siteConfig.name}</p>
          {hasAddress && <p>{fullAddress}</p>}
          {isFilled(siteConfig.phone.display) && <p>{siteConfig.phone.display}</p>}
          {isFilled(siteConfig.email) && <p>{siteConfig.email}</p>}
          {isFilled(siteConfig.kvk) && <p>KvK {siteConfig.kvk}</p>}
          {isFilled(siteConfig.btw) && <p>BTW {siteConfig.btw}</p>}
        </div>
      </header>

      <div className="mt-6 flex flex-wrap items-start justify-between gap-6">
        <div>
          <h1 className="text-2xl font-bold">Offerte</h1>
          <p className="text-[#5B5B63]">{quote.number}</p>
        </div>
        <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5 text-right text-xs">
          <dt className="text-[#5B5B63]">Datum</dt>
          <dd>{date(quote.createdAt || new Date())}</dd>
          <dt className="text-[#5B5B63]">Geldig tot</dt>
          <dd>{date(quote.validUntil)}</dd>
        </dl>
      </div>

      <section className="mt-5 rounded-lg bg-[#F5F5F6] p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-[#8F6A0A]">Klant</p>
        <p className="font-semibold">{customer.name || "—"}</p>
        {customer.email && <p>{customer.email}</p>}
        {customer.phone && <p>{customer.phone}</p>}
      </section>

      <table className="mt-6 w-full border-collapse">
        <thead>
          <tr className="border-b-2 border-[#121214] text-left text-xs uppercase tracking-wide text-[#5B5B63]">
            <th className="py-2 pr-3 font-semibold">Reparatie</th>
            <th className="py-2 pr-3 font-semibold">Garantie</th>
            <th className="py-2 text-right font-semibold">Prijs</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={i} className="border-b border-[#E4E4E7] align-top">
              <td className="py-2.5 pr-3">
                {l.deviceName && <span className="block text-xs text-[#5B5B63]">{l.deviceName}</span>}
                <span className="font-semibold">{l.name}</span>
                {l.quality && <span> ({l.quality})</span>}
              </td>
              <td className="py-2.5 pr-3 text-xs text-[#5B5B63]">{lineWarranty(l) || "Geen garantietermijn"}</td>
              <td className="py-2.5 text-right font-semibold">{euro(l.price)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={2} className="pt-3 text-right text-[#5B5B63]">Subtotaal</td>
            <td className="pt-3 text-right">{euro(quote.subtotal)}</td>
          </tr>
          {quote.discount > 0 && (
            <tr>
              <td colSpan={2} className="text-right text-[#5B5B63]">Korting</td>
              <td className="text-right">- {euro(quote.discount)}</td>
            </tr>
          )}
          <tr>
            <td colSpan={2} className="pt-2 text-right text-base font-bold">Totaal (incl. BTW)</td>
            <td className="pt-2 text-right text-lg font-bold text-[#8F6A0A]">{euro(quote.total)}</td>
          </tr>
        </tfoot>
      </table>

      <section className="mt-6 rounded-lg border border-[#EBD9A8] bg-[#FBF6E8] p-4">
        <p className="font-semibold">Garantie</p>
        <p>{warrantySummary}. Op diensten zoals waterschade en software geldt geen garantietermijn.</p>
        {siteDomain && <p>Voorwaarden en garantie: {siteDomain}/voorwaarden</p>}
      </section>

      {quote.note && <p className="mt-4 whitespace-pre-line">{quote.note}</p>}

      <p className="mt-6 text-xs text-[#5B5B63]">
        Alle prijzen zijn inclusief BTW. Gratis diagnose is altijd inbegrepen; de prijs wordt pas definitief na akkoord van de klant.
      </p>
      <div className="mt-8 grid grid-cols-2 gap-10 text-xs text-[#5B5B63]">
        <div className="border-t border-[#121214] pt-1">Datum akkoord</div>
        <div className="border-t border-[#121214] pt-1">Handtekening klant</div>
      </div>
    </article>
  )
}
