import mongoose from 'mongoose';

const institutePlanSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Plan name is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    tagline: {
      type: String,
      default: '',
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      default: 0,
    },
    original_price: {
      type: Number,
      default: 0,
    },
    currency: {
      type: String,
      default: 'INR',
      trim: true,
    },
    // Expiration Tenure Fields
    validity: {
      type: String,
      default: '1 Year', // e.g. "30 Days", "3 Months", "6 Months", "1 Year", "Lifetime"
    },
    validity_days: {
      type: Number,
      default: 365,
    },
    duration_value: {
      type: Number,
      default: 1,
    },
    duration_unit: {
      type: String,
      enum: ['days', 'months', 'years', 'lifetime'],
      default: 'years',
    },
    is_free: {
      type: Boolean,
      default: false,
    },
    is_popular: {
      type: Boolean,
      default: false,
    },
    badge: {
      type: String,
      default: '', // e.g. "100% FREE", "MOST POPULAR", "BEST VALUE", "FEATURED PARTNER"
    },
    color_theme: {
      type: String,
      enum: ['emerald', 'amber', 'purple', 'blue', 'rose', 'indigo', 'slate', 'teal'],
      default: 'blue',
    },
    tagline_color: {
      type: String,
      default: 'theme', // 'theme', 'slate_dark', 'slate_muted', 'accent_box'
    },
    features: [
      {
        type: String,
        trim: true,
      },
    ],
    // Listing Capabilities & Accessibility Quotas
    max_leads: {
      type: Number,
      default: 100, // -1 for unlimited
    },
    show_contact_number: {
      type: Boolean,
      default: true,
    },
    show_whatsapp: {
      type: Boolean,
      default: true,
    },
    show_website_link: {
      type: Boolean,
      default: true,
    },
    show_social_links: {
      type: Boolean,
      default: false,
    },
    verified_badge: {
      type: Boolean,
      default: false,
    },
    similar_institute_recommendation: {
      type: Boolean,
      default: false,
    },
    homepage_banner_ads: {
      type: Boolean,
      default: false,
    },
    top_placement_ads: {
      type: Boolean,
      default: false,
    },
    sidebar_in_feed_ads: {
      type: Boolean,
      default: false,
    },
    listing_approval: {
      type: String,
      enum: ['standard', 'priority'],
      default: 'standard',
    },
    lead_notifications: {
      type: String,
      enum: ['none', 'email', 'email_dashboard', 'whatsapp_email'],
      default: 'none',
    },
    ai_recommendation: {
      type: Boolean,
      default: false,
    },
    priority_ranking: {
      type: String,
      enum: ['standard', 'higher', 'featured', 'priority', 'top_sponsored'],
      default: 'standard',
    },
    analytics_access: {
      type: Boolean,
      default: false,
    },
    custom_cta: {
      type: Boolean,
      default: false,
    },
    comparison_rows: [
      {
        label: { type: String, trim: true, required: true },
        type: { type: String, enum: ['boolean', 'text'], default: 'boolean' },
        included: { type: Boolean, default: true },
        value: { type: String, trim: true, default: '' },
      },
    ],
    dynamic_features: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    flash_deals: [
      {
        title: { type: String, trim: true, default: 'Limited Time Flash Deal' },
        discount_percent: { type: Number, default: 0 },
        flash_price: { type: Number, default: 0 },
        starts_at: { type: Date, default: Date.now },
        ends_at: { type: Date, default: null },
        is_active: { type: Boolean, default: true },
      },
    ],
    button_text: {
      type: String,
      default: 'Select Plan',
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

const InstitutePlan =
  mongoose.models.InstitutePlan ||
  mongoose.model('InstitutePlan', institutePlanSchema, 'institute_plans');

export default InstitutePlan;

