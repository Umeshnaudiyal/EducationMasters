import mongoose from 'mongoose';

const mcqPageSeoSchema = new mongoose.Schema(
  {
    page_type: {
      type: String,
      enum: ['state', 'state_exam', 'state_topic', 'subject', 'exam', 'custom'],
      required: true,
      index: true,
    },
    page_key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    state: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'State',
    },
    state_slug: {
      type: String,
      trim: true,
      lowercase: true,
      index: true,
      default: '',
    },
    state_name: {
      type: String,
      default: '',
    },
    exam: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Exam',
    },
    exam_slug: {
      type: String,
      trim: true,
      lowercase: true,
      index: true,
      default: '',
    },
    exam_name: {
      type: String,
      default: '',
    },
    topic: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic',
    },
    topic_slug: {
      type: String,
      trim: true,
      lowercase: true,
      index: true,
      default: '',
    },
    topic_name: {
      type: String,
      default: '',
    },
    subject: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subject',
    },
    subject_slug: {
      type: String,
      trim: true,
      lowercase: true,
      index: true,
      default: '',
    },
    subject_name: {
      type: String,
      default: '',
    },
    custom_h1: {
      type: String,
      trim: true,
      default: '',
    },
    meta_title: {
      type: String,
      trim: true,
      default: '',
    },
    meta_description: {
      type: String,
      trim: true,
      default: '',
    },
    meta_keywords: {
      type: String,
      trim: true,
      default: '',
    },
    canonical_url: {
      type: String,
      trim: true,
      default: '',
    },
    top_content_html: {
      type: String,
      default: '',
    },
    bottom_content_html: {
      type: String,
      default: '',
    },
    faqs: [
      {
        question: {
          type: String,
          required: true,
          trim: true,
        },
        answer: {
          type: String,
          required: true,
          trim: true,
        },
      },
    ],
    featured_filter: {
      min_years: {
        type: Number,
        default: 0,
      },
      repeat_only: {
        type: Boolean,
        default: false,
      },
    },
    is_active: {
      type: Boolean,
      default: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    updated_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

mcqPageSeoSchema.index({ state_slug: 1, exam_slug: 1 });
mcqPageSeoSchema.index({ state_slug: 1, topic_slug: 1 });
mcqPageSeoSchema.index({ page_type: 1, is_active: 1 });

const McqPageSeo = mongoose.models.McqPageSeo || mongoose.model('McqPageSeo', mcqPageSeoSchema, 'mcq_page_seo');
export default McqPageSeo;

