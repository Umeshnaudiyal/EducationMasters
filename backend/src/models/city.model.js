import mongoose from 'mongoose';

const citySchema = new mongoose.Schema(
  {
    sql_id: { type: Number, index: true },
    name: {
      type: String,
      required: [true, 'City name is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, 'City slug is required'],
      lowercase: true,
      trim: true,
    },
    country: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Country',
      index: true,
    },
    country_id: {
      type: Number,
      index: true,
    },
    state: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'State',
      required: [true, 'State reference is required'],
      index: true,
    },
    state_id: {
      type: Number,
      index: true,
    },
    district: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'District',
      default: null,
      index: true,
    },
    district_id: {
      type: Number,
      default: null,
      index: true,
    },
    is_major: {
      type: Boolean,
      default: false,
      index: true,
    },
    is_active: {
      type: Boolean,
      default: true,
      index: true,
    },
    description: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Same city name/slug can legitimately exist in different states (e.g., Bilaspur, Udaipur, Chamba)
citySchema.index({ state: 1, slug: 1 }, { unique: true });
citySchema.index({ state: 1, name: 1 });
citySchema.index({ country: 1, state: 1, district: 1 });
citySchema.index({ name: 'text' });

const City = mongoose.models.City || mongoose.model('City', citySchema);

export default City;

