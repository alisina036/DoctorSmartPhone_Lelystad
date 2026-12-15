import mongoose, { Schema } from "mongoose"

const LineSchema = new Schema(
  {
    repairId: String,
    deviceName: String,
    name: { type: String, required: true },
    quality: String,
    price: { type: Number, required: true, min: 0 },
    warrantyMonths: { type: Number, default: null },
    custom: { type: Boolean, default: false },
  },
  { _id: false },
)

const QuoteSchema = new Schema(
  {
    number: { type: String, required: true, unique: true },
    status: { type: String, enum: ["concept", "verzonden", "akkoord", "afgewezen"], default: "concept" },
    customer: { name: String, email: String, phone: String },
    note: String,
    lines: { type: [LineSchema], default: [] },
    discount: { type: Number, default: 0 },
    subtotal: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    validUntil: Date,
    sentAt: Date,
  },
  { timestamps: true },
)
QuoteSchema.index({ createdAt: -1 })

export const Quote = mongoose.models.Quote || mongoose.model("Quote", QuoteSchema)
