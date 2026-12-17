import mongoose from 'mongoose';

const institutePlanFeatureSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    label: {
      type: String,
      required: [true, 'Feature label is required'],
      trim: true,
    },
    type: {
      type: String,
      enum: ['boolean', 'text'],
      default: 'boolean',
    },
    default_included: {
      type: Boolean,
      default: false,
    },
    default_value: {
      type: String,
      trim: true,
      default: '',
    },
    icon: {
      type: String,
      trim: true,
      default: 'Sparkles',
    },
    is_active: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

const InstitutePlanFeature =
  mongoose.models.InstitutePlanFeature ||
  mongoose.model('InstitutePlanFeature', institutePlanFeatureSchema);

export default InstitutePlanFeature;

