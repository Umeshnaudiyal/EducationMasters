import mongoose from 'mongoose';

const subjectSchema = new mongoose.Schema(
  {
    sql_id: { type: Number, index: true },
    subject_code: {
      type: Number,
      unique: true,
      sparse: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
      minlength: [2, 'Subject name must be at least 2 characters long'],
      maxlength: [200, 'Subject name cannot exceed 200 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Slug is required'],
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    image: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      default: '',
    },
    description_hi: {
      type: String,
      default: '',
    },
    mcq_title: {
      type: String,
      default: '',
      trim: true,
    },
    mcq_title_hi: {
      type: String,
      default: '',
      trim: true,
    },
    seo: {
      allow_indexing: { type: Boolean, default: true },
      custom_h1: { type: String, default: '' },
      meta_title: { type: String, default: '' },
      meta_keywords: { type: String, default: '' },
      meta_description: { type: String, default: '' },
    },
    seo_hi: {
      custom_h1: { type: String, default: '' },
      meta_title: { type: String, default: '' },
      meta_keywords: { type: String, default: '' },
      meta_description: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

const Subject = mongoose.models.Subject || mongoose.model('Subject', subjectSchema, 'subjects');
export default Subject;
