import mongoose, { Schema } from "mongoose"

const RepairLineSchema = new Schema(
  {
    repairId: String,
    name: { type: String, required: true },
    quality: String,
    price: { type: Number, default: null, min: 0 },
    custom: { type: Boolean, default: false },
  },
  { _id: false },
)

// Reparatieticket: een toestel dat een klant bij ons achterlaat.
// De pincode wordt nooit standaard opgehaald (select: false), komt nooit in lijsten of mails en wordt gewist bij "opgehaald".
const RepairTicketSchema = new Schema(
  {
    number: { type: String, required: true, unique: true },
    status: { type: String, enum: ["ingenomen", "in_reparatie", "wacht_op_onderdeel", "klaar", "opgehaald"], default: "ingenomen" },
    customer: { name: String, email: String, phone: String },
    device: { id: String, name: String },
    imei: { type: String, default: "" },
    pin: { type: String, default: "", select: false },
    repairs: { type: [RepairLineSchema], default: [] },
    description: { type: String, default: "" },
    notes: { type: String, default: "" },
    amount: { type: Number, default: null, min: 0 }, // null = nader te bepalen
    intakeMailAt: Date,
    readyMailAt: Date,
    readyAt: Date,
    pickedUpAt: Date,
  },
  { timestamps: true },
)
RepairTicketSchema.index({ createdAt: -1 })
RepairTicketSchema.index({ status: 1, createdAt: -1 })

export const RepairTicket = mongoose.models.RepairTicket || mongoose.model("RepairTicket", RepairTicketSchema)
