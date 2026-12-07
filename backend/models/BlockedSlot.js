import mongoose from 'mongoose'

const blockedSlotSchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true,
      index: true,
    },
    time_slot: {
      type: String,
      required: true, // e.g. '09:00 AM' or 'ALL' for full day
    },
    mode: {
      type: String,
      enum: ['all', 'online', 'offline'],
      default: 'all',
    },
    department: {
      type: String,
      default: '',
      trim: true,
    },
    reason: {
      type: String,
      default: 'Doctor unavailable',
      trim: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    doctorName: {
      type: String,
      default: '',
      trim: true,
    },
  },
  {
    timestamps: true,
  }
)

blockedSlotSchema.methods.toApiObject = function toApiObject() {
  return {
    id: this._id.toString(),
    date: this.date,
    time_slot: this.time_slot,
    mode: this.mode,
    department: this.department,
    reason: this.reason,
    doctorName: this.doctorName,
    createdAt: this.createdAt,
  }
}

export const BlockedSlot =
  mongoose.models.BlockedSlot || mongoose.model('BlockedSlot', blockedSlotSchema)
