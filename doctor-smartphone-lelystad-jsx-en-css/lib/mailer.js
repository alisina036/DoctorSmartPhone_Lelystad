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
