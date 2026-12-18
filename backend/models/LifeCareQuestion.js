import mongoose from 'mongoose'

const lifeCareQuestionSchema = new mongoose.Schema(
  {
    questionId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    label: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['select', 'radio', 'date', 'textarea', 'text'],
      default: 'text',
    },
    required: {
      type: Boolean,
      default: true,
    },
    placeholder: {
      type: String,
      default: '',
      trim: true,
    },
    options: {
      type: [String],
      default: [],
    },
    optionsFrom: {
      type: String,
      default: '',
      trim: true,
    },
    conditionalOn: {
      questionId: { type: String, default: '' },
      equals: { type: String, default: '' },
    },
    order: {
      type: Number,
      default: 0,
      index: true,
    },
    active: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
)

export default mongoose.model('LifeCareQuestion', lifeCareQuestionSchema)
