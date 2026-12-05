import mongoose from 'mongoose'

const bookingSchema = new mongoose.Schema(
  {
    reference: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    booking_type: {
      type: String,
      enum: ['consultation', 'lab'],
      required: true,
    },
    booking_mode: {
      type: String,
      enum: ['online', 'offline'],
      required: true,
    },
    department: {
      type: String,
      default: '',
      trim: true,
    },
    doctor_name: {
      type: String,
      default: '',
      trim: true,
    },
    test_name: {
      type: String,
      default: '',
      trim: true,
    },
    booking_date: {
      type: String,
      required: true,
      index: true,
    },
    time_slot: {
      type: String,
      required: true,
    },
    patient_name: {
      type: String,
      required: true,
      trim: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    email: {
      type: String,
      default: '',
      trim: true,
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['confirmed', 'completed', 'cancelled'],
      default: 'confirmed',
      index: true,
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
)

bookingSchema.index({
  booking_date: 1,
  booking_mode: 1,
  booking_type: 1,
  status: 1,
})

bookingSchema.methods.toApiObject = function toApiObject() {
  return {
    id: this._id.toString(),
    reference: this.reference,
    userId: this.userId ? this.userId.toString() : null,
    booking_type: this.booking_type,
    booking_mode: this.booking_mode,
    department: this.department,
    doctor_name: this.doctor_name,
    test_name: this.test_name,
    booking_date: this.booking_date,
    time_slot: this.time_slot,
    patient_name: this.patient_name,
    phone: this.phone,
    email: this.email,
    notes: this.notes,
    status: this.status,
    created_at: this.created_at,
  }
}

export const Booking = mongoose.models.Booking || mongoose.model('Booking', bookingSchema)
