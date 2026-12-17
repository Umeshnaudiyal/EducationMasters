import mongoose from 'mongoose';

const courseSchema = new mongoose.Schema(
  {
    sql_id: { type: Number, index: true },
    user_id: { type: Number, default: 0 },
    name: { type: String, required: true, trim: true },
    slug: { type: String, index: true, trim: true },
    info: { type: String, default: '' },
    description: { type: String, default: '' },
    disabled: { type: Boolean, default: false },
    in_institute_filter: { type: Boolean, default: false, index: true },

    // Optional duration (e.g., "6 Months", "1 Year", "3 Years", "45 Days")
    duration: { type: String, trim: true, default: '' },
    course_duration: { type: String, trim: true, default: '' },

    // Optional fees (e.g., "₹25,000", "50,000", "₹15,000 / Semester")
    fees: { type: String, trim: true, default: '' },
    course_fees: { type: String, trim: true, default: '' },

    // Ownership & Custom Scope (Institute / User Specific vs Global Master)
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    created_by_users: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
      default: [],
      index: true,
    },
    user_ids: {
      type: [{ type: Number }],
      default: [],
      index: true,
    },
    institute_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Institute', default: null, index: true },
    is_custom: { type: Boolean, default: false, index: true },
    is_global: { type: Boolean, default: false, index: true },

    // Institute Category reference
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InstituteCategory',
      default: null,
      index: true,
    },
    institute_category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'InstituteCategory',
      default: null,
      index: true,
    },
    institute_categories: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: 'InstituteCategory' }],
      default: [],
      index: true,
    },
  },
  { timestamps: true }
);

// Auto-sync duration <-> course_duration and fees <-> course_fees
courseSchema.pre('save', function (next) {
  if (this.duration && !this.course_duration) {
    this.course_duration = this.duration;
  } else if (this.course_duration && !this.duration) {
    this.duration = this.course_duration;
  }

  if (this.fees && !this.course_fees) {
    this.course_fees = this.fees;
  } else if (this.course_fees && !this.fees) {
    this.fees = this.course_fees;
  }
  next();
});

const Course = mongoose.model('Course', courseSchema);
export default Course;
