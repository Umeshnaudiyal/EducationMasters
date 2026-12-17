import mongoose from 'mongoose';

const studyClassSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Class title is required'],
      trim: true,
      minlength: [1, 'Class title must not be empty'],
      maxlength: [200, 'Class title cannot exceed 200 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Slug is required'],
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    image: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    subjects: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subject',
      },
    ],
    topics: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Topic',
      },
    ],
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

studyClassSchema.index({ subjects: 1, order: 1, title: 1 });
studyClassSchema.index({ topics: 1 });

const StudyClass =
  mongoose.models.StudyClass || mongoose.model('StudyClass', studyClassSchema, 'study_classes');

export default StudyClass;

