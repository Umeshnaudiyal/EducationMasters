import mongoose from 'mongoose';
import { slugify } from '../utils/slug.js';

export const CALCULATOR_TYPES = [
  'ppf',
  'emi',
  'epf',
  'home_loan',
  'car_loan',
  'education_loan',
  'rd',
  'fd',
  'sip',
  'lumpsum',
  'simple_interest',
  'compound_interest',
  'gst',
  'nps',
  'age',
  'percentage',
];

const toolFaqSchema = new mongoose.Schema(
  {
    question: { type: String, default: '', trim: true },
    answer: { type: String, default: '' },
  },
  { _id: true }
);

const toolSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Tool name is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ToolCategory',
      required: [true, 'Category is required'],
      index: true,
    },
    subCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ToolSubCategory',
      default: null,
      index: true,
    },
    calculatorType: {
      type: String,
      enum: CALCULATOR_TYPES,
      default: 'ppf',
      index: true,
    },
    badgeLabel: {
      type: String,
      default: '',
      trim: true,
    },
    shortDescription: {
      type: String,
      default: '',
      trim: true,
    },
    content: {
      type: String,
      default: '',
    },
    featuredImage: {
      type: String,
      trim: true,
      default: '',
    },
    calculatorConfig: {
      amountLabel: { type: String, default: 'Investment Amount' },
      defaultAmount: { type: Number, default: 10000 },
      minAmount: { type: Number, default: 500 },
      maxAmount: { type: Number, default: 150000 },
      stepAmount: { type: Number, default: 500 },

      rateLabel: { type: String, default: 'Rate of Interest (p.a)' },
      defaultRate: { type: Number, default: 7.1 },
      minRate: { type: Number, default: 1 },
      maxRate: { type: Number, default: 25 },
      stepRate: { type: Number, default: 0.1 },
      isRateEditable: { type: Boolean, default: true },

      tenureLabel: { type: String, default: 'Time Period' },
      defaultTenure: { type: Number, default: 15 },
      minTenure: { type: Number, default: 1 },
      maxTenure: { type: Number, default: 30 },
      stepTenure: { type: Number, default: 1 },
      tenureUnit: { type: String, enum: ['years', 'months'], default: 'years' },

      extraConfig: { type: mongoose.Schema.Types.Mixed, default: {} },
    },
    faqs: [toolFaqSchema],
    displayOrder: {
      type: Number,
      default: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['published', 'draft'],
      default: 'published',
      index: true,
    },
    seo: {
      metaTitle: { type: String, default: '', trim: true },
      metaDescription: { type: String, default: '', trim: true },
      metaKeywords: { type: String, default: '', trim: true },
      allowIndexing: { type: Boolean, default: true },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

toolSchema.index({ category: 1, subCategory: 1, slug: 1 }, { unique: true });

toolSchema.pre('validate', function (next) {
  if (!this.slug && this.name) {
    this.slug = slugify(this.name);
  } else if (this.slug) {
    this.slug = slugify(this.slug);
  }
  next();
});

const Tool = mongoose.models.Tool || mongoose.model('Tool', toolSchema, 'tools');

export default Tool;

