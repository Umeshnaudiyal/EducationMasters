import mongoose from 'mongoose';

// Helper to sanitize and normalize institute upload paths
const sanitizeUploadUrl = (val) => {
  if (!val || typeof val !== 'string') return val || null;
  let clean = val.trim();
  if (!clean || clean === 'null' || clean === 'undefined') return null;

  // Handle absolute educationmasters.in domain paths
  clean = clean.replace(/^https?:\/\/educationmasters\.in\/assets\/uploads\//i, '/uploads/');
  clean = clean.replace(/^https?:\/\/educationmasters\.in\/uploads\//i, '/uploads/');

  // Remove /assets/ or assets/ prefix followed by uploads/
  clean = clean.replace(/^\/?assets\/uploads\//i, '/uploads/');

  // Remove /assets/ or assets/ prefix followed by institutes/
  clean = clean.replace(/^\/?assets\/institutes\//i, '/uploads/institutes/');

  // Ensure leading slash if starting with uploads/
  if (clean.startsWith('uploads/')) {
    clean = `/${clean}`;
  }

  return clean;
};

const instituteSchema = new mongoose.Schema(
  {
    sql_id: { type: Number, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, index: true, trim: true },
    email: { type: String, trim: true },
    phone: { type: String, trim: true },
    video: { type: String, default: null },
    gmap: { type: String, default: null },
    website: { type: String, default: null },
    city: { type: String, default: null },
    locality: { type: String, default: null, trim: true },
    logo: {
      type: String,
      default: null,
      set: sanitizeUploadUrl,
    },
    cover: {
      type: String,
      default: null,
      set: sanitizeUploadUrl,
    },
    address: { type: String, default: '' },
    about: { type: String, default: '' },
    establishment_year: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['publish', 'draft', 'pending', 'rejected', 'trash'],
      default: 'draft',
      index: true,
    },
    rejection_reason: { type: String, default: '', trim: true },
    
    // Mongoose ObjectId References
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    user_id: Number,
    
    editor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    editor_id: Number,
    
    approver: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approver_id: Number,
    
    state: { type: mongoose.Schema.Types.ObjectId, ref: 'State' },
    state_id: Number,
    
    district: { type: mongoose.Schema.Types.ObjectId, ref: 'District' },
    district_id: Number,

    city_ref: { type: mongoose.Schema.Types.ObjectId, ref: 'City', default: null, index: true },
    city_id: { type: Number, default: null },

    courses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
    facilities: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Facility' }],
    category: { type: String, default: 'Coaching Institute', trim: true },
    institute_category: { type: mongoose.Schema.Types.ObjectId, ref: 'InstituteCategory', default: null, index: true },
    
    // Listing Membership Plan & Payment
    plan: { type: mongoose.Schema.Types.ObjectId, ref: 'InstitutePlan', default: null },
    plan_name: { type: String, default: 'Free', trim: true },
    payment_status: {
      type: String,
      default: 'unpaid',
      trim: true,
      index: true,
    },
    plan_assigned_at: { type: Date, default: null },
    plan_expires_at: { type: Date, default: null },
    plan_notes: { type: String, default: '', trim: true },
    payment_order_id: { type: String, default: null },
    payment_id: { type: String, default: null },
    
    // Contact Person & Numbers
    contact_person: { type: String, default: '', trim: true },
    whatsapp: { type: String, default: '', trim: true },
    alternate_phone: { type: String, default: '', trim: true },

    // Ratings & Reviews Aggregation
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviews_count: { type: Number, default: 0, min: 0 },

    // Social Links & Gallery
    socialLinks: { type: mongoose.Schema.Types.Mixed, default: {} },
    gallery: [{ type: String }],
    
    services: [{ type: String, trim: true }],
    paymentMode: [{ type: String, trim: true }],
    openingHours: { type: mongoose.Schema.Types.Mixed, default: {} },
    media: { type: [mongoose.Schema.Types.Mixed], default: [] },
    faqs: [
      {
        question: { type: String, default: '', trim: true },
        answer: { type: String, default: '', trim: true },
      },
    ],
    seo: {
      meta_title: { type: String, default: '', trim: true },
      meta_description: { type: String, default: '', trim: true },
      meta_keywords: { type: String, default: '', trim: true },
      allow_indexing: { type: Boolean, default: true },
    },
    deleted_at: { type: Date, default: null },
  },
  { timestamps: true }
);

const Institute = mongoose.model('Institute', instituteSchema);
export default Institute;
