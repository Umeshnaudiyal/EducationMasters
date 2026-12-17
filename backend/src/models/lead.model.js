import mongoose from 'mongoose';

const followUpSchema = new mongoose.Schema(
  {
    status: {
      type: String,
      required: true,
      trim: true,
    },
    nextFollowUpDate: {
      type: String,
      default: null,
    },
    nextFollowUpTime: {
      type: String,
      default: null,
    },
    doneBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    doneByName: {
      type: String,
      default: null,
      trim: true,
    },
    doneByRole: {
      type: String,
      default: null,
      trim: true,
    },
    doneByRefId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const leadSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true,
      maxlength: [120, 'Name cannot exceed 120 characters'],
    },
    mobileNo: {
      type: String,
      required: [true, 'Mobile number is required'],
      trim: true,
      index: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
    },
    country: {
      type: String,
      default: 'India',
      trim: true,
    },
    state: {
      type: String,
      default: null,
      trim: true,
    },
    city: {
      type: String,
      default: null,
      trim: true,
    },
    institute: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Institute',
      required: [true, 'Institute ID is required'],
      index: true,
    },
    instituteName: {
      type: String,
      default: null,
      trim: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      default: null,
    },
    courseName: {
      type: String,
      default: null,
      trim: true,
    },
    preferredYear: {
      type: String,
      trim: true,
      default: null,
      index: true,
    },
    interestedCourse: {
      type: String,
      trim: true,
      default: null,
    },
    leadType: {
      type: String,
      enum: ['Fresh', 'Hot', 'Warm', 'Cold'],
      default: 'Fresh',
      index: true,
    },
    sourceType: {
      type: String,
      default: 'Website',
      trim: true,
      index: true,
    },
    verified: {
      email: {
        type: Boolean,
        default: false,
      },
      otp: {
        type: Boolean,
        default: false,
      },
      call: {
        type: Boolean,
        default: false,
      },
    },
    leadStage: {
      type: String,
      enum: ['Pending', 'Contacted', 'In Follow-up', 'Admitted', 'Rejected'],
      default: 'Pending',
      index: true,
    },
    message: {
      type: String,
      trim: true,
      default: null,
    },
    status: {
      type: String,
      default: 'All Leads',
      trim: true,
      index: true,
    },
    followUpDate: {
      type: String,
      default: null,
      index: true,
    },
    nextFollowUpTime: {
      type: String,
      default: null,
    },
    admissionDate: {
      type: Date,
      default: null,
    },
    remarks: {
      type: String,
      trim: true,
      default: null,
    },
    isRejected: {
      type: Boolean,
      default: false,
      index: true,
    },
    isAdmitted: {
      type: Boolean,
      default: false,
      index: true,
    },
    followup: [followUpSchema],
  },
  {
    timestamps: true,
  }
);

leadSchema.index({ institute: 1, createdAt: -1 });
leadSchema.index({ leadStage: 1, leadType: 1 });
leadSchema.index({ name: 'text', mobileNo: 'text', email: 'text' });

const Lead = mongoose.models.Lead || mongoose.model('Lead', leadSchema);

export default Lead;

