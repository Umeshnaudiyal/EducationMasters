import mongoose from 'mongoose';
import { slugify } from '../utils/slug.js';

const faqItemSchema = new mongoose.Schema(
  {
    question: { type: String, default: '', trim: true },
    answer: { type: String, default: '' },
  },
  { _id: true }
);

const tableRowSchema = new mongoose.Schema(
  {
    year: { type: String, default: '', trim: true },
    description: { type: String, default: '', trim: true },
    file: { type: String, default: '', trim: true },
  },
  { _id: true }
);

const liveNewsItemSchema = new mongoose.Schema(
  {
    time: { type: String, default: '', trim: true },
    title: { type: String, default: '', trim: true },
    description: { type: String, default: '' },
    link: { type: String, default: '', trim: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const courseGuidePageSchema = new mongoose.Schema(
  {
    courseName: { type: String, required: true, trim: true },
    courseSlug: { type: String, required: true, trim: true, lowercase: true, index: true },
    courseGroupId: { type: String, required: true, trim: true, lowercase: true, index: true },

    sectionType: { type: String, required: true, trim: true, lowercase: true },
    sectionName: { type: String, required: true, trim: true },
    sectionSlug: { type: String, required: true, trim: true, lowercase: true },

    pageSlug: { type: String, required: true, trim: true, lowercase: true },

    title: { type: String, required: true, trim: true },
    summary: { type: String, default: '' },
    content: { type: String, default: '' },

    faqs: { type: [faqItemSchema], default: [] },
    tableData: { type: [tableRowSchema], default: [] },
    liveNews: { type: [liveNewsItemSchema], default: [] },
    selectedInstitutes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Institute',
      },
    ],

    featuredImage: { type: String, default: '' },

    announcementText: { type: String, default: '', trim: true },
    dateRangeText: { type: String, default: '', trim: true },
    ctaLabel: { type: String, default: '', trim: true },
    ctaUrl: { type: String, default: '', trim: true },

    ageEligibility: {
      enabled: { type: Boolean, default: false },
      minAgeYears: { type: Number, default: null },
      maxAgeYears: { type: Number, default: null },
      asOfDate: { type: String, default: '', trim: true },
      minDob: { type: String, default: '', trim: true },
      maxDob: { type: String, default: '', trim: true },
      note: { type: String, default: '', trim: true },
      categoryRules: {
        type: [
          new mongoose.Schema(
            {
              label: { type: String, default: '', trim: true },
              minAgeYears: { type: Number, default: null },
              maxAgeYears: { type: Number, default: null },
              minDob: { type: String, default: '', trim: true },
              maxDob: { type: String, default: '', trim: true },
            },
            { _id: true }
          ),
        ],
        default: [],
      },
    },

    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    authorName: { type: String, default: '', trim: true },

    details: { type: mongoose.Schema.Types.Mixed, default: {} },
    displayOrder: { type: Number, default: 0 },

    seo: {
      allowIndexing: { type: Boolean, default: true },
      metaTitle: { type: String, default: '', trim: true },
      metaKeywords: { type: String, default: '', trim: true },
      metaDescription: { type: String, default: '', trim: true },
    },

    status: {
      type: String,
      enum: ['draft', 'published'],
      default: 'draft',
      index: true,
    },

    isApproved: {
      type: Boolean,
      default: true,
      index: true,
    },

    isDeleted: { type: Boolean, default: false, index: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

courseGuidePageSchema.index(
  { courseSlug: 1, sectionSlug: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);
courseGuidePageSchema.index(
  { pageSlug: 1 },
  { unique: true, partialFilterExpression: { isDeleted: false } }
);
courseGuidePageSchema.index({
  isDeleted: 1,
  status: 1,
  isApproved: 1,
  displayOrder: 1,
  createdAt: -1,
});
courseGuidePageSchema.index({ isDeleted: 1, courseGroupId: 1, sectionSlug: 1 });

courseGuidePageSchema.pre('validate', function (next) {
  if (this.courseSlug && this.sectionSlug) {
    this.pageSlug = slugify(`${this.courseSlug}-${this.sectionSlug}`);
  }
  next();
});

const courseGuideConfigSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true },
    year: { type: String, default: '2026', trim: true },
  },
  { timestamps: true }
);

export const CourseGuideConfig =
  mongoose.models.CourseGuideConfig ||
  mongoose.model('CourseGuideConfig', courseGuideConfigSchema);

const CourseGuidePage =
  mongoose.models.CourseGuidePage ||
  mongoose.model('CourseGuidePage', courseGuidePageSchema);

export default CourseGuidePage;

