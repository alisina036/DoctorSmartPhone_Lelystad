import mongoose, { Schema } from "mongoose"

// Offerte-aanvraag van een klant via de website (bijv. voor verzekering of zakelijk).
const QuoteRequestSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
    phone: { type: String, default: "", trim: true, maxlength: 40 },
    device: { type: String, default: "", trim: true, maxlength: 120 },
    repair: { type: String, default: "", trim: true, maxlength: 160 },
    company: { type: String, default: "", trim: true, maxlength: 120 }, // bedrijf of verzekering + dossiernummer
    message: { type: String, default: "", trim: true, maxlength: 1500 },
    status: { type: String, enum: ["nieuw", "opgepakt", "afgehandeld"], default: "nieuw", index: true },
    ipHash: { type: String, default: "" }, // alleen een hash, nooit het IP-adres zelf
  },
  { timestamps: true },
)
QuoteRequestSchema.index({ createdAt: -1 })

export const QuoteRequest = mongoose.models.QuoteRequest || mongoose.model("QuoteRequest", QuoteRequestSchema)
