import mongoose from 'mongoose';

const topicPlanSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Plan name is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, 'Plan slug is required'],
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    price: {
      type: Number,
      required: true,
      default: 99,
      min: 0,
    },
    originalPrice: {
      type: Number,
      default: 299,
      min: 0,
    },
    durationType: {
      type: String,
      enum: ['lifetime', 'days', 'months', 'years'],
      default: 'lifetime',
    },
    durationValue: {
      type: Number,
      default: 0,
    },
    validityLabel: {
      type: String,
      trim: true,
      default: 'Lifetime Access',
    },
    badge: {
      type: String,
      trim: true,
      default: 'LIFETIME PASS',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    features: {
      type: [String],
      default: [],
    },
    isDefault: {
      type: Boolean,
      default: false,
      index: true,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

const TopicPlan =
  mongoose.models.TopicPlan || mongoose.model('TopicPlan', topicPlanSchema);

export default TopicPlan;

