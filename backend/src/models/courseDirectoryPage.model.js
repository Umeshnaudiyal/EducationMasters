import mongoose from 'mongoose';

const courseDirectoryPageSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true,
      index: true,
    },
    scope_type: {
      type: String,
      enum: ['country', 'state', 'city'],
      required: true,
      index: true,
    },
    scope_key: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    country: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Country',
      default: null,
      index: true,
    },
    country_name: {
      type: String,
      default: '',
      trim: true,
    },
    country_slug: {
      type: String,
      default: '',
      lowercase: true,
      trim: true,
      index: true,
    },
    state: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'State',
      default: null,
      index: true,
    },
    state_name: {
      type: String,
      default: '',
      trim: true,
    },
    state_slug: {
      type: String,
      default: '',
      lowercase: true,
      trim: true,
      index: true,
    },
    city: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'City',
      default: null,
      index: true,
    },
    city_name: {
      type: String,
      default: '',
      trim: true,
    },
    city_slug: {
      type: String,
      default: '',
      lowercase: true,
      trim: true,
      index: true,
    },
    title: {
      type: String,
      default: '',
      trim: true,
    },
    description: {
      type: String,
      default: '',
    },
    seo: {
      meta_title: { type: String, default: '', trim: true },
      meta_description: { type: String, default: '', trim: true },
      meta_keywords: { type: String, default: '', trim: true },
      allow_indexing: { type: Boolean, default: true },
    },
    is_active: {
      type: Boolean,
      default: true,
      index: true,
    },
    updated_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

courseDirectoryPageSchema.index({ course: 1, scope_key: 1 }, { unique: true });
courseDirectoryPageSchema.index({ course: 1, scope_type: 1, is_active: 1 });

const CourseDirectoryPage = mongoose.model('CourseDirectoryPage', courseDirectoryPageSchema);

export default CourseDirectoryPage;

