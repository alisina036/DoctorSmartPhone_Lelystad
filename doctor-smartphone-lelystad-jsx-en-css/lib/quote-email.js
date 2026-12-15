import { siteConfig, fullAddress, warrantySummary, isFilled } from "@/config/siteConfig"
import { euro, lineWarranty } from "@/lib/quote"

const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const nl = (d) => new Date(d).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" })

/** Nette HTML-mail voor een offerte. Alle waarden worden ge-escaped. */
export function buildQuoteEmail(quote) {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || (isFilled(siteConfig.url) ? siteConfig.url : "")).replace(/\/$/, "")
  const logo = base ? `<img src="${esc(base + siteConfig.logo.srcOnLight)}" alt="${esc(siteConfig.name)}" height="44" style="height:44px;width:auto;display:block;" />` : `<strong style="font-size:20px;">${esc(siteConfig.name)}</strong>`
  const c = siteConfig.colors
  const rows = quote.lines
    .map(
      (l) => `<tr>
      <td style="padding:10px;border-bottom:1px solid #e5e7eb;">
        ${l.deviceName ? `<div style="font-size:12px;color:#6b7280;">${esc(l.deviceName)}</div>` : ""}
        <div style="font-weight:600;">${esc(l.name)}${l.quality ? ` <span style="font-weight:400;">(${esc(l.quality)})</span>` : ""}</div>
        ${lineWarranty(l) ? `<div style="font-size:12px;color:#6b7280;">${esc(lineWarranty(l))}</div>` : ""}
      </td>
      <td style="padding:10px;border-bottom:1px solid #e5e7eb;text-align:right;white-space:nowrap;">${euro(l.price)}</td>
    </tr>`,
    )
    .join("")
  const discountRow = quote.discount > 0 ? `<tr><td style="padding:6px 10px;text-align:right;">Korting</td><td style="padding:6px 10px;text-align:right;">- ${euro(quote.discount)}</td></tr>` : ""
  return `<!doctype html><html lang="nl"><body style="margin:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#121214;">
  <div style="max-width:640px;margin:0 auto;padding:24px;">
    <div style="background:#fff;border:1px solid #e4e4e7;border-radius:14px;overflow:hidden;">
      <div style="padding:20px 24px;border-bottom:3px solid ${c.secondary};">${logo}</div>
      <div style="padding:24px;">
        <p style="margin:0 0 4px;font-size:13px;color:#6b7280;">Offerte ${esc(quote.number)}</p>
        <h1 style="margin:0 0 16px;font-size:22px;">Uw offerte voor de reparatie</h1>
        <p style="margin:0 0 16px;">Beste ${esc(quote.customer?.name || "klant")},<br/>hierbij ontvangt u onze offerte. Deze is geldig tot ${esc(nl(quote.validUntil))}.</p>
        <table style="width:100%;border-collapse:collapse;font-size:14px;">${rows}${discountRow}
          <tr><td style="padding:12px 10px;text-align:right;font-weight:700;">Totaal (incl. BTW)</td><td style="padding:12px 10px;text-align:right;font-weight:700;color:${c.primary};font-size:18px;">${euro(quote.total)}</td></tr>
        </table>
        <div style="margin-top:16px;padding:12px 14px;background:#FBF6E8;border-radius:10px;font-size:13px;"><strong>Garantie:</strong> ${esc(warrantySummary)}.</div>
        ${base ? `<p style="margin:12px 0 0;font-size:12px;color:#6b7280;">Onze <a href="${esc(base)}/voorwaarden" style="color:#6b7280;">voorwaarden en garantie</a> zijn van toepassing.</p>` : ""}
        ${quote.note ? `<p style="margin:16px 0 0;font-size:14px;white-space:pre-line;">${esc(quote.note)}</p>` : ""}
        <p style="margin:20px 0 0;font-size:14px;">Akkoord? Antwoord op deze e-mail of bel ons${isFilled(siteConfig.phone.display) ? ` op ${esc(siteConfig.phone.display)}` : ""}.</p>
      </div>
      <div style="padding:14px 24px;background:#0E0E10;color:#C9C9C9;font-size:12px;">${esc(siteConfig.name)} · ${esc(fullAddress)}</div>
    </div>
  </div></body></html>`
}
