import mongoose from 'mongoose';

const optionSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      trim: true,
      uppercase: true, // A, B, C, D, E
    },
    en: {
      type: String,
      default: '',
      trim: true,
    },
    hi: {
      type: String,
      default: '',
      trim: true,
    },
    image: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { _id: false }
);

const mockTestQuestionSchema = new mongoose.Schema(
  {
    test: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MockTest',
      required: [true, 'Associated Mock Test is required'],
      index: true,
    },
    series: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MockTestSeries',
      index: true,
    },
    section_name: {
      type: String,
      required: [true, 'Section name is required (e.g. Reasoning, Quant, English, GA)'],
      trim: true,
      default: 'General',
      index: true,
    },
    section_order: {
      type: Number,
      default: 1,
    },
    sub_section_name: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    sub_section_order: {
      type: Number,
      default: 1,
    },
    question_number: {
      type: Number,
      required: true,
      index: true,
    },
    question_type: {
      type: String,
      enum: ['single_choice', 'multiple_choice', 'numerical'],
      default: 'single_choice',
    },
    positive_marks: {
      type: Number,
      default: 1,
    },
    negative_marks: {
      type: Number,
      default: 0.25,
    },
    instruction: {
      en: { type: String, default: '', trim: true },
      hi: { type: String, default: '', trim: true },
    },
    question_text: {
      en: { type: String, default: '', trim: true },
      hi: { type: String, default: '', trim: true },
    },
    question_image: {
      type: String,
      default: '',
      trim: true,
    },
    options: {
      type: [optionSchema],
      validate: {
        validator: function (opts) {
          return opts && opts.length >= 2;
        },
        message: 'A question must have at least 2 options',
      },
    },
    correct_option: {
      type: String,
      required: [true, 'Correct option key (e.g. A, B, C, D) is required'],
      trim: true,
      uppercase: true,
    },
    explanation: {
      en: { type: String, default: '', trim: true },
      hi: { type: String, default: '', trim: true },
      image: { type: String, default: '', trim: true },
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'draft'],
      default: 'active',
      index: true,
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
  }
);

// Compound index for fast retrieval of questions for a test ordered by section & number
mockTestQuestionSchema.index({ test: 1, section_order: 1, question_number: 1 });

const MockTestQuestion =
  mongoose.models.MockTestQuestion ||
  mongoose.model('MockTestQuestion', mockTestQuestionSchema);

export default MockTestQuestion;

