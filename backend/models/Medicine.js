import mongoose from 'mongoose'

const medicineSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    defaultDosage: {
      type: String,
      default: '1-0-1',
      trim: true,
    },
    defaultDuration: {
      type: String,
      default: '5 days',
      trim: true,
    },
    defaultInstructions: {
      type: String,
      default: 'After food',
      trim: true,
    },
    category: {
      type: String,
      default: 'Tablet',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
)

medicineSchema.methods.toApiObject = function toApiObject() {
  return {
    id: this._id.toString(),
    name: this.name,
    defaultDosage: this.defaultDosage,
    defaultDuration: this.defaultDuration,
    defaultInstructions: this.defaultInstructions,
    category: this.category,
  }
}

export const Medicine =
  mongoose.models.Medicine || mongoose.model('Medicine', medicineSchema)
