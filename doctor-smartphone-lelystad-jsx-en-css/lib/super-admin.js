import crypto from "node:crypto"
import jwt from "jsonwebtoken"
import { getAdminSessionCookieName, verifyAdminSessionToken } from "@/lib/admin-session"

// Tweede slot voor de beheerpagina (/admin/beheer): boven op de gewone admin-login moet de super-admin zich
// nogmaals legitimeren met SUPER_ADMIN_EMAIL en een wachtwoord dat als scrypt-hash in SUPER_ADMIN_PASSWORD_HASH staat
// (maak de hash met `node scripts/hash-super-password.mjs`). Er staat nooit een wachtwoord in de code of in git.
const MAX_AGE_SECONDS = 60 * 30

const secret = () => process.env.ADMIN_JWT_SECRET || ""
const adminEmail = () => (process.env.SUPER_ADMIN_EMAIL || "").trim().toLowerCase()
const sha = (v) => crypto.createHash("sha256").update(String(v)).digest()
const safeEqual = (a, b) => crypto.timingSafeEqual(sha(a), sha(b))

export const getSuperCookieName = () => getAdminSessionCookieName().replace("admin", "super")
export const getSuperMaxAgeSeconds = () => MAX_AGE_SECONDS

export function isSuperConfigured() {
  return Boolean(adminEmail() && (process.env.SUPER_ADMIN_PASSWORD_HASH || "").startsWith("scrypt:") && secret())
}

// Formaat: scrypt:N:r:p:salt(base64url):hash(base64url) (geen "$", zodat Coolify en dotenv er niets mee doen).
function verifyScrypt(password, stored) {
  try {
    const [scheme, n, r, p, salt, hash] = String(stored).split(":")
    if (scheme !== "scrypt" || !salt || !hash) return false
    const expected = Buffer.from(hash, "base64url")
    const actual = crypto.scryptSync(String(password), Buffer.from(salt, "base64url"), expected.length, {
      N: Number(n),
      r: Number(r),
      p: Number(p),
      maxmem: 128 * Number(n) * Number(r) * 2,
    })
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected)
  } catch {
    return false
  }
}

/** Controleert e-mail en wachtwoord; rekent altijd de volledige hash uit, ook bij een verkeerd e-mailadres. */
export function verifySuperCredentials(email, password) {
  if (!isSuperConfigured()) return false
  const emailOk = safeEqual(String(email || "").trim().toLowerCase(), adminEmail())
  const passwordOk = verifyScrypt(password || "", process.env.SUPER_ADMIN_PASSWORD_HASH)
  return emailOk && passwordOk
}

export function createSuperToken() {
  return jwt.sign({ purpose: "super", email: adminEmail() }, secret(), { expiresIn: MAX_AGE_SECONDS })
}

export function verifySuperToken(token) {
  if (!token || !secret() || !isSuperConfigured()) return false
  try {
    const payload = jwt.verify(token, secret(), { algorithms: ["HS256"] })
    return payload.purpose === "super" && payload.email === adminEmail()
  } catch {
    return false
  }
}

/** Voor route handlers: null als alles klopt, anders een Response (404 = niet ingesteld, 401/403 = geen toegang). */
export function superGuard(request) {
  const json = (error, status) => Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } })
  if (!isSuperConfigured()) return json("Niet beschikbaar.", 404)
  if (!verifyAdminSessionToken(request.cookies.get(getAdminSessionCookieName())?.value)) return json("Niet ingelogd.", 401)
  if (!verifySuperToken(request.cookies.get(getSuperCookieName())?.value)) return json("Alleen voor de super-admin.", 403)
  return null
}

export function superCookieOptions(maxAge = MAX_AGE_SECONDS) {
  return { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/", maxAge }
}
