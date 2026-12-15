import { siteConfig, fullAddress, hasAddress, filledOpeningHours, isFilled } from "@/config/siteConfig"
import { euro } from "@/lib/quote"

const esc = (v) => String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const nl = (d) => new Date(d).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" })

const siteBase = () => (process.env.NEXT_PUBLIC_SITE_URL || process.env.SITE_URL || (isFilled(siteConfig.url) ? siteConfig.url : "")).replace(/\/$/, "")

/** Gedeelde mailopmaak: kop met logo, inhoud, winkelgegevens en openingstijden. Openingstijden die nog niet zijn ingevuld worden weggelaten. */
function layout({ title, intro, body }) {
  const base = siteBase()
  const c = siteConfig.colors
  const logo = base
    ? `<img src="${esc(base + siteConfig.logo.srcOnLight)}" alt="${esc(siteConfig.name)}" height="44" style="height:44px;width:auto;display:block;" />`
    : `<strong style="font-size:20px;">${esc(siteConfig.name)}</strong>`
  const hours = filledOpeningHours
    .map((h) => `<tr><td style="padding:2px 16px 2px 0;color:#6b7280;">${esc(h.day)}</td><td style="padding:2px 0;">${esc(h.hours)}</td></tr>`)
    .join("")
  const contact = [
    hasAddress ? esc(fullAddress) : "",
    isFilled(siteConfig.phone?.display) ? `Tel. ${esc(siteConfig.phone.display)}` : "",
    isFilled(siteConfig.email) ? esc(siteConfig.email) : "",
  ].filter(Boolean)
  return `<!doctype html><html lang="nl"><body style="margin:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#121214;">
  <div style="max-width:640px;margin:0 auto;padding:24px;">
    <div style="background:#fff;border:1px solid #e4e4e7;border-radius:14px;overflow:hidden;">
      <div style="padding:20px 24px;border-bottom:3px solid ${c.secondary};">${logo}</div>
      <div style="padding:24px;">
        <h1 style="margin:0 0 12px;font-size:22px;">${esc(title)}</h1>
        <p style="margin:0 0 16px;">${intro}</p>
        ${body}
        ${
          contact.length || hours
            ? `<div style="margin-top:24px;padding:14px 16px;background:#f4f4f5;border-radius:10px;font-size:13px;">
          <strong>${esc(siteConfig.name)}</strong><br/>${contact.join("<br/>")}
          ${hours ? `<table style="margin-top:10px;font-size:13px;border-collapse:collapse;">${hours}</table>` : ""}
        </div>`
            : ""
        }
      </div>
      <div style="padding:14px 24px;background:#0E0E10;color:#C9C9C9;font-size:12px;">${esc(siteConfig.name)}${hasAddress ? ` · ${esc(fullAddress)}` : ""}</div>
    </div>
  </div></body></html>`
}

const detailRows = (t, { showPrice }) => {
  const repairs = (t.repairs || [])
    .map((r) => `${esc(r.name)}${r.quality ? ` (${esc(r.quality)})` : ""}`)
    .join("<br/>")
  const rows = [
    ["Reparatienummer", `<strong>${esc(t.number)}</strong>`],
    ["Toestel", esc(t.device?.name || "—")],
    repairs ? ["Reparatie", repairs] : null,
    t.description ? ["Omschrijving", esc(t.description).replace(/\n/g, "<br/>")] : null,
    showPrice ? ["Prijs", t.amount === null || t.amount === undefined ? "Nader te bepalen" : `<strong>${euro(t.amount)}</strong> (incl. BTW)`] : null,
  ].filter(Boolean)
  return `<table style="width:100%;border-collapse:collapse;font-size:14px;">${rows
    .map((r) => `<tr><td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;color:#6b7280;width:38%;vertical-align:top;">${r[0]}</td><td style="padding:8px 10px;border-bottom:1px solid #e5e7eb;">${r[1]}</td></tr>`)
    .join("")}</table>`
}

/** Bevestiging dat we het toestel hebben ingenomen. Bevat nooit de pincode. */
export function buildIntakeEmail(t) {
  return layout({
    title: "We hebben uw toestel ontvangen",
    intro: `Beste ${esc(t.customer?.name || "klant")},<br/>bedankt voor het achterlaten van uw toestel op ${esc(nl(t.createdAt || new Date()))}. Hieronder staan de gegevens van uw reparatie. Bewaar deze mail goed: het reparatienummer heeft u nodig bij het ophalen.`,
    body: `${detailRows(t, { showPrice: true })}
      <p style="margin:16px 0 0;font-size:14px;">We nemen contact met u op zodra de reparatie klaar is, of als er iets onverwachts blijkt.${
        t.amount === null || t.amount === undefined ? " De definitieve prijs hoort u van ons voordat we beginnen aan een reparatie die duurder uitvalt." : ""
      }</p>`,
  })
}

/** Melding dat het toestel klaarligt. */
export function buildReadyEmail(t) {
  const amount = t.amount === null || t.amount === undefined
  return layout({
    title: "Uw toestel is klaar om op te halen",
    intro: `Beste ${esc(t.customer?.name || "klant")},<br/>goed nieuws: uw ${esc(t.device?.name || "toestel")} is gerepareerd en ligt klaar. U kunt het tijdens onze openingstijden komen ophalen. Neem dit reparatienummer mee.`,
    body: `${detailRows(t, { showPrice: false })}
      <div style="margin-top:16px;padding:14px 16px;background:#FBF6E8;border-radius:10px;font-size:15px;">
        <strong>Te betalen bij ophalen:</strong> ${amount ? "het bedrag wordt bij het ophalen met u doorgenomen" : `<strong style="font-size:18px;">${euro(t.amount)}</strong> (incl. BTW)`}
      </div>`,
  })
}
