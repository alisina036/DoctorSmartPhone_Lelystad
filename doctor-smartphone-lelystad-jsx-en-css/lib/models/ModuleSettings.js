import mongoose, { Schema } from "mongoose"

// Eén document (_id "modules") met per module een aan/uit-vlag. Zie lib/module-registry.js en lib/modules.js.
const ModuleSettingsSchema = new Schema(
  {
    _id: { type: String },
    flags: { type: Schema.Types.Mixed, default: {} },
    updatedBy: { type: String, default: "" },
  },
  { timestamps: true },
)

export const ModuleSettings = mongoose.models.ModuleSettings || mongoose.model("ModuleSettings", ModuleSettingsSchema)
