import mongoose from 'mongoose';

const instituteCategorySchema = new mongoose.Schema(
  {
    sql_id: { type: Number, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, unique: true, index: true, trim: true },
    description: { type: String, default: '', trim: true },
    // References to academic courses belonging to this institute category
    courses: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Course' }],
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
      index: true,
    },
    order: { type: Number, default: 0 },
    color: { type: String, default: 'blue', trim: true },
    icon: { type: String, default: '', trim: true },
    svg_icon: { type: String, default: '', trim: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for total courses linked
instituteCategorySchema.virtual('coursesCount').get(function () {
  return Array.isArray(this.courses) ? this.courses.length : 0;
});

const InstituteCategory =
  mongoose.models.InstituteCategory ||
  mongoose.model('InstituteCategory', instituteCategorySchema);

export default InstituteCategory;

