import crypto from "node:crypto"
import jwt from "jsonwebtoken"

// Inloggen werkt uitsluitend met ADMIN_EMAIL en ADMIN_PASSWORD uit .env.local.
const COOKIE_NAME = "dsl_admin_session"
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7

// Zonder ADMIN_JWT_SECRET is er bewust geen standaardsleutel: niemand kan dan inloggen.
function secret() {
  return process.env.ADMIN_JWT_SECRET || ""
}

function safeEqual(a, b) {
  const hash = (value) => crypto.createHash("sha256").update(String(value)).digest()
  return crypto.timingSafeEqual(hash(a), hash(b))
}

export function getAdminSessionCookieName() {
  return COOKIE_NAME
}

// Een onschuldige aanwijzing (geen sessie) dat deze browser is ingelogd, zodat de publieke navbar zonder extra
// aanvraag weet of hij de admin-knop moet tonen. De echte controle blijft de httpOnly-sessiecookie.
export function getAdminHintCookieName() {
  return "admin_hint"
}

export function getAdminSessionMaxAgeSeconds() {
  return MAX_AGE_SECONDS
}

export function validateAdminCredentials(email, password) {
  const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase()
  const adminPassword = process.env.ADMIN_PASSWORD || ""
  if (!adminEmail || !adminPassword || !secret()) return null

  const emailOk = safeEqual(String(email || "").trim().toLowerCase(), adminEmail)
  const passwordOk = safeEqual(password || "", adminPassword)
  return emailOk && passwordOk ? { email: adminEmail, role: "admin" } : null
}

export function createAdminSessionToken(user) {
  return jwt.sign({ email: user.email, role: "admin" }, secret(), { expiresIn: MAX_AGE_SECONDS })
}

export function verifyAdminSessionToken(token) {
  if (!token || typeof token !== "string" || !secret()) return false
  try {
    const payload = jwt.verify(token, secret(), { algorithms: ["HS256"] })
    // Een gewijzigd ADMIN_EMAIL maakt oude sessies ongeldig.
    return payload.email === (process.env.ADMIN_EMAIL || "").trim().toLowerCase()
  } catch {
    return false
  }
}
