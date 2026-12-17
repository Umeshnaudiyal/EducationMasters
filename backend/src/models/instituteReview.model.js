import mongoose from 'mongoose';

const instituteReviewSchema = new mongoose.Schema(
  {
    institute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institute',
      required: [true, 'Institute ID is required'],
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Reviewer name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      trim: true,
      default: '',
      lowercase: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5'],
      default: 5,
    },
    comment: {
      type: String,
      required: [true, 'Review comment is required'],
      trim: true,
      maxlength: [2000, 'Review comment cannot exceed 2000 characters'],
    },
    status: {
      type: String,
      enum: ['published', 'pending', 'rejected', 'trash'],
      default: 'published',
      index: true,
    },
    is_verified: {
      type: Boolean,
      default: false,
    },
    helpful_count: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient sorting by institute and creation date
instituteReviewSchema.index({ institute: 1, status: 1, createdAt: -1 });

const InstituteReview = mongoose.model('InstituteReview', instituteReviewSchema);
export default InstituteReview;

