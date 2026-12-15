import nodemailer from "nodemailer"
import { siteConfig, isFilled } from "@/config/siteConfig"

// Gedeelde SMTP-instellingen voor offertes. SMTP_* gaat voor; Gmail gebruikt smtp.gmail.com op poort 587
// (poort 465 wordt door veel VPS-providers geblokkeerd).
function settings() {
  const host = process.env.SMTP_HOST
  const port = Number(process.env.SMTP_PORT) || 587
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS
  if (host && user && pass) return { host, port, user, pass }
  const gmailUser = process.env.GMAIL_USER
  const gmailPass = process.env.GMAIL_APP_PASSWORD || process.env.GMAIL_PASS
  if (gmailUser && gmailPass) return { host: "smtp.gmail.com", port: 587, user: gmailUser, pass: gmailPass }
  return null
}

export const isMailConfigured = () => Boolean(settings())

export const fromAddress = () =>
  process.env.APPOINTMENTS_FROM_EMAIL || process.env.SMTP_USER || process.env.GMAIL_USER || (isFilled(siteConfig.email) ? siteConfig.email : "")

export async function sendMail(message) {
  const s = settings()
  if (!s) throw new Error("E-mail is nog niet ingesteld (SMTP_* of GMAIL_* in de omgevingsvariabelen).")
  const transport = nodemailer.createTransport({
    host: s.host,
    port: s.port,
    secure: s.port === 465,
    requireTLS: s.port !== 465,
    auth: { user: s.user, pass: s.pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 15000,
  })
  return transport.sendMail({ from: { name: siteConfig.name, address: fromAddress() }, ...message })
}

/** Winkeladres voor kopieën en meldingen: QUOTE_BCC_EMAIL, anders APPOINTMENTS_TO_EMAIL, anders het adres uit siteConfig. */
export const shopAddress = () => {
  const found = [process.env.QUOTE_BCC_EMAIL, process.env.APPOINTMENTS_TO_EMAIL, isFilled(siteConfig.email) ? siteConfig.email : ""]
    .map((v) => String(v || "").trim())
    .find((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))
  return found || ""
}

/** Welke variabelen ontbreken, in gewone taal. Leeg als de mail is ingesteld. */
export function missingMailSettings() {
  if (isMailConfigured()) return []
  const missing = ["SMTP_HOST", "SMTP_USER", "SMTP_PASS"].filter((k) => !process.env[k])
  return missing.length === 3 && (process.env.GMAIL_USER || process.env.GMAIL_APP_PASSWORD || process.env.GMAIL_PASS)
    ? [process.env.GMAIL_USER ? "GMAIL_APP_PASSWORD" : "GMAIL_USER"]
    : missing
}

/** Leesbare melding voor de beheerder bij een mislukte mail (nooit met wachtwoorden). */
export function describeMailError(error) {
  const s = settings()
  const target = s ? `${s.host}:${s.port}` : "de mailserver"
  const code = String(error?.code || "")
  const reply = Number(error?.responseCode) || 0
  if (!s) return `E-mail is nog niet ingesteld. Ontbrekend in .env.local: ${missingMailSettings().join(", ")}. Herstart daarna de server.`
  if (code === "EAUTH" || [530, 534, 535].includes(reply)) {
    return `${target} weigert de inloggegevens (${reply || "EAUTH"}). Controleer SMTP_USER en SMTP_PASS in .env.local: het wachtwoord van de mailbox klopt niet of is gewijzigd. Test het eerst in de webmail en herstart daarna de server.`
  }
  if (["ECONNECTION", "ETIMEDOUT", "ESOCKET", "ECONNREFUSED", "ENOTFOUND", "EDNS", "EAI_AGAIN"].includes(code)) {
    return `Geen verbinding met ${target}. Controleer SMTP_HOST en SMTP_PORT, en of je netwerk of firewall die poort toestaat (${code}).`
  }
  if (code === "ETLS" || /certificate|tls|ssl/i.test(String(error?.message))) {
    return `De beveiligde verbinding met ${target} mislukte (${code || "TLS"}). Controleer SMTP_PORT (465 = SSL, 587 = STARTTLS).`
  }
  if (code === "EENVELOPE" || [550, 551, 552, 553, 554].includes(reply)) {
    return `De mailserver weigerde een adres of het bericht (${reply || code}). Controleer het e-mailadres van de klant en het afzenderadres (APPOINTMENTS_FROM_EMAIL).`
  }
  return `Versturen mislukt via ${target}: ${String(error?.message || "onbekende fout").slice(0, 160)}`
}
