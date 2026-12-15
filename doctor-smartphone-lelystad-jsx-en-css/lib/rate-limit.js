import mongoose from "mongoose"
import { createHash } from "crypto"
import connectDB from "@/lib/mongodb"

// Eenvoudige begrenzing per IP-adres, bewaard in MongoDB (serverless-functies delen geen geheugen).
// Er wordt alleen een hash van het IP-adres bewaard; oude regels verdwijnen vanzelf (TTL-index).
let indexReady = false

const hashOf = (value) =>
  createHash("sha256").update(`${process.env.ADMIN_SESSION_SECRET || process.env.MONGODB_URI || "salt"}:${value}`).digest("hex").slice(0, 32)

export const clientKey = (request) => {
  const forwarded = request.headers.get("x-nf-client-connection-ip") || request.headers.get("x-forwarded-for") || ""
  return hashOf(forwarded.split(",")[0].trim() || "onbekend")
}

/**
 * Telt een poging voor `key` in het venster en geeft terug of die nog mag.
 * `limits` is een lijst van { windowSeconds, max }, bijv. 5 per uur en 15 per dag.
 */
export async function allowAttempt(scope, key, limits) {
  await connectDB()
  const col = mongoose.connection.db.collection("ratelimits")
  if (!indexReady) {
    await col.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }).catch(() => {})
    indexReady = true
  }
  for (const { windowSeconds, max } of limits) {
    const bucket = Math.floor(Date.now() / 1000 / windowSeconds)
    const res = await col.findOneAndUpdate(
      { _id: `${scope}:${key}:${windowSeconds}:${bucket}` },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((bucket + 1) * windowSeconds * 1000 + 60_000) } },
      { upsert: true, returnDocument: "after" },
    )
    const count = (res?.value ?? res)?.count ?? 1
    if (count > max) return false
  }
  return true
}

export const hashIp = clientKey
