import mongoose from 'mongoose'

const responseItemSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true, trim: true },
    questionText: { type: String, required: true, trim: true },
    answer: { type: String, default: '', trim: true },
  },
  { _id: false }
)

const lifeCareEnquirySchema = new mongoose.Schema(
  {
    ticketId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    name: {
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
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    otpVerificationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'OtpVerification',
      required: true,
      unique: true,
    },
    responses: {
      type: [responseItemSchema],
      default: [],
    },
    attachments: {
      type: [
        {
          name: { type: String, default: '' },
          mimeType: { type: String, default: '' },
          dataUrl: { type: String, default: '' },
        },
      ],
      default: [],
    },
    status: {
      type: String,
      enum: ['New', 'In Progress', 'Resolved'],
      default: 'New',
      index: true,
    },
    assignedTo: {
      type: String,
      default: '',
      trim: true,
    },
    convertedBookingRef: {
      type: String,
      default: '',
      trim: true,
    },
    remarks: {
      type: String,
      default: '',
      trim: true,
    },
    updatedBy: {
      type: String,
      default: '',
      trim: true,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
)

export default mongoose.model('LifeCareEnquiry', lifeCareEnquirySchema)
