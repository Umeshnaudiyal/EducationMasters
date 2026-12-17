import mongoose from 'mongoose';

const stateTabSeoSchema = new mongoose.Schema(
  {
    allow_indexing: { type: Boolean, default: true },
    custom_h1: { type: String, default: '', trim: true },
    meta_title: { type: String, default: '', trim: true },
    meta_keywords: { type: String, default: '', trim: true },
    meta_description: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const stateTabContentSchema = new mongoose.Schema(
  {
    title: { type: String, default: '', trim: true },
    subtitle: { type: String, default: '', trim: true },
    featured_image: { type: String, default: '', trim: true },
    top_description: { type: String, default: '' },
    bottom_description: { type: String, default: '' },
    title_hi: { type: String, default: '', trim: true },
    top_description_hi: { type: String, default: '' },
    bottom_description_hi: { type: String, default: '' },
    seo: { type: stateTabSeoSchema, default: () => ({}) },
    seo_hi: { type: stateTabSeoSchema, default: () => ({}) },
  },
  { _id: false }
);

const stateSchema = new mongoose.Schema(
  {
    sql_id: { type: Number, index: true },
    name: {
      type: String,
      required: [true, 'State name is required'],
      trim: true,
      minlength: [2, 'State name must be at least 2 characters long'],
      maxlength: [100, 'State name cannot exceed 100 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Slug is required'],
      trim: true,
      lowercase: true,
      index: true,
    },
    country: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Country',
    },
    country_id: Number,
    image: {
      type: String,
      default: '',
    },
    state_number: {
      type: String,
      default: '',
    },
    governor: {
      type: String,
      default: '',
    },
    chief_minister: {
      type: String,
      default: '',
    },
    capital: {
      type: String,
      default: '',
    },
    land_area: {
      type: String,
      default: '',
    },
    population: {
      type: String,
      default: '',
    },
    about_state: {
      type: String,
      default: '',
    },
    overview_content: {
      type: String,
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
    job_description: {
      type: String,
      default: '',
    },
    institute_description: {
      type: String,
      default: '',
    },
    jobs_title: {
      type: String,
      default: '',
      trim: true,
    },
    jobs_subtitle: {
      type: String,
      default: '',
      trim: true,
    },
    jobs_seo: {
      allow_indexing: { type: Boolean, default: true },
      meta_title: { type: String, default: '', trim: true },
      meta_keywords: { type: String, default: '', trim: true },
      meta_description: { type: String, default: '', trim: true },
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
    tab_contents: {
      overview: { type: stateTabContentSchema, default: () => ({}) },
      jobs: { type: stateTabContentSchema, default: () => ({}) },
      admit_cards: { type: stateTabContentSchema, default: () => ({}) },
      results: { type: stateTabContentSchema, default: () => ({}) },
      mcq: { type: stateTabContentSchema, default: () => ({}) },
      articles: { type: stateTabContentSchema, default: () => ({}) },
      news: { type: stateTabContentSchema, default: () => ({}) },
      syllabus: { type: stateTabContentSchema, default: () => ({}) },
      exam_calendar: { type: stateTabContentSchema, default: () => ({}) },
      institute: { type: stateTabContentSchema, default: () => ({}) },
    },
  },
  { timestamps: true }
);

const State = mongoose.models.State || mongoose.model('State', stateSchema, 'states');
export default State;
