import mongoose, { Schema, Model } from 'mongoose'

export interface IRepair {
  id: string
  deviceId: string
  name: string
  price: number
  order?: number
  // Op aanvraag: de prijs is niet vast en wordt per klant bepaald (price = 0).
  onRequest?: boolean
  // Garantie in maanden voor deze reparatie (zonder kwaliteitsopties). Leeg = geen termijn vermeld.
  warrantyMonths?: number | null
  // Kwaliteitsopties (origineel, premium, basic, ...), per optie een eigen prijs en garantie.
  qualities?: Array<{
    name: string
    price: number
    enabled: boolean
    onRequest?: boolean
    warrantyMonths?: number | null
  }>
  screenQualities?: Array<{
    name: string
    price: number
    enabled: boolean
  }>
}

const RepairSchema = new Schema<IRepair>({
  id: { type: String, required: true, unique: true },
  deviceId: { type: String, required: true },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  order: { type: Number, default: 0 },
  onRequest: { type: Boolean, default: false },
  warrantyMonths: { type: Number, default: null },
  qualities: [
    new Schema(
      {
        name: { type: String, required: true },
        price: { type: Number, required: true, default: 0 },
        enabled: { type: Boolean, required: true, default: true },
        onRequest: { type: Boolean, default: false },
        warrantyMonths: { type: Number, default: null },
      },
      { _id: false }
    )
  ],
  screenQualities: [
    new Schema(
      {
        name: { type: String, required: true },
        price: { type: Number, required: true, default: 0 },
        enabled: { type: Boolean, required: true, default: false },
      },
      { _id: false }
    )
  ],
}, { timestamps: true })

// Prijzen per toestel, in volgorde, en per reparatiesoort binnen een toestel.
RepairSchema.index({ deviceId: 1, order: 1, name: 1 })
RepairSchema.index({ name: 1 })

export const Repair: Model<IRepair> = mongoose.models.Repair || mongoose.model<IRepair>('Repair', RepairSchema)
