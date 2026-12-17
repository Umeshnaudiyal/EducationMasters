import mongoose from 'mongoose';

const advertSchema = new mongoose.Schema(
  {
    sql_id: { type: Number, index: true },
    slot_key: { type: String, sparse: true, index: true, trim: true },
    active: { type: Boolean, default: true, index: true },
    ad_type: {
      type: String,
      enum: ['banner', 'carousel', 'custom_code', 'default'],
      default: 'banner',
    },
    slides: [
      {
        image_url: { type: String, trim: true },
        target_url: { type: String, trim: true },
        alt_text: { type: String, trim: true },
      },
    ],
    rotation_interval: { type: Number, default: 30 }, // In seconds, default 30s
    media: { type: mongoose.Schema.Types.ObjectId, ref: 'Media' },
    media_id: Number,
    location: { type: String, trim: true },
    page_location: { type: String, trim: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, index: true, trim: true },
    size: { type: String, trim: true },
    dimensions: { type: String, trim: true },
    image_url: { type: String, trim: true },
    target_url: { type: String, trim: true },
    hlink: { type: String, trim: true },
    title: { type: String, trim: true },
    subtitle: { type: String, trim: true },
    button_text: { type: String, trim: true },
    rel: { type: String, default: 'sponsored nofollow noopener noreferrer' },
    open_in_new_tab: { type: Boolean, default: true },
    target_states: [{ type: String, trim: true }], // Specific state slugs (e.g. ['uttarakhand', 'delhi']), or empty for all
    apply_to_pages: {
      type: String,
      enum: ['both', 'jobs_only', 'portal_only'],
      default: 'both',
    },
    code: { type: String }, // For AdSense, script, or custom HTML snippets
    impressions: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
    notes: { type: String },
    start_date: { type: Date },
    end_date: { type: Date },
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

const Advert = mongoose.model('Advert', advertSchema);
export default Advert;
