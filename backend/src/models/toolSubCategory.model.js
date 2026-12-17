import mongoose from 'mongoose';
import { slugify } from '../utils/slug.js';

const toolSubCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Sub-category name is required'],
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
      required: [true, 'Parent category is required'],
      index: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    icon: {
      type: String,
      default: 'Calculator',
      trim: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    seo: {
      metaTitle: { type: String, default: '', trim: true },
      metaDescription: { type: String, default: '', trim: true },
      metaKeywords: { type: String, default: '', trim: true },
      allowIndexing: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

toolSubCategorySchema.index({ category: 1, slug: 1 }, { unique: true });

toolSubCategorySchema.pre('validate', function (next) {
  if (!this.slug && this.name) {
    this.slug = slugify(this.name);
  } else if (this.slug) {
    this.slug = slugify(this.slug);
  }
  next();
});

const ToolSubCategory =
  mongoose.models.ToolSubCategory ||
  mongoose.model('ToolSubCategory', toolSubCategorySchema, 'tool_sub_categories');

export default ToolSubCategory;

