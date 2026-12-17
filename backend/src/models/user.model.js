import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getSecondsUntilMidnight } from '../utils/session.js';

const userSchema = new mongoose.Schema(
  {
    sql_id: { type: Number, index: true },
    role_id: Number,
    social_id: Number,
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    nicename: {
      type: String,
      trim: true,
      maxlength: [100, 'Username cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
      maxlength: [150, 'Email cannot exceed 150 characters'],
    },
    phone: {
      type: String,
      trim: true,
      validate: {
        validator: function (v) {
          if (!v) return true;
          return /^[+]?[\d\s-]{7,15}$/.test(v);
        },
        message: 'Please provide a valid phone number (7-15 digits)',
      },
    },
    password: {
      type: String,
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: [
          'superadmin',
          'admin',
          'editor',
          'author',
          'writer',
          'institute',
          'institute_admin',
          'institute_employee',
          'user',
          'subscriber',
        ],
        message: '{VALUE} is not a valid user role',
      },
      default: 'user',
      index: true,
    },
    permissions: [{ type: String }],
    institute_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Institute' },
    subscription: {
      plan: { type: String, default: 'free' },
      startDate: { type: Date },
      expiryDate: { type: Date },
      isActive: { type: Boolean, default: true },
      maxUsers: { type: Number, default: 5 },
    },
    topicSubscription: {
      planId: { type: mongoose.Schema.Types.ObjectId, ref: 'TopicPlan', default: null },
      planName: { type: String, default: '' },
      isLifetime: { type: Boolean, default: false },
      startDate: { type: Date },
      expiryDate: { type: Date, default: null },
      isActive: { type: Boolean, default: false },
    },
    image: { type: String, trim: true },
    bio: {
      type: String,
      trim: true,
      maxlength: [1500, 'Bio cannot exceed 1500 characters'],
    },
    website: {
      type: String,
      trim: true,
      validate: {
        validator: function (v) {
          if (!v) return true;
          return /^(https?:\/\/)?([a-zA-Z0-9.-]+)\.([a-zA-Z]{2,})([/a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=-]*)*\/?$/i.test(v);
        },
        message: 'Please provide a valid website URL',
      },
    },
    twitter: {
      type: String,
      trim: true,
      validate: {
        validator: function (v) {
          if (!v) return true;
          return /^(https?:\/\/)?([a-zA-Z0-9.-]+)\.([a-zA-Z]{2,})([/a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=-]*)*\/?$/i.test(v);
        },
        message: 'Please provide a valid Twitter/X profile link',
      },
    },
    facebook: {
      type: String,
      trim: true,
      validate: {
        validator: function (v) {
          if (!v) return true;
          return /^(https?:\/\/)?([a-zA-Z0-9.-]+)\.([a-zA-Z]{2,})([/a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=-]*)*\/?$/i.test(v);
        },
        message: 'Please provide a valid Facebook profile link',
      },
    },
    instagram: {
      type: String,
      trim: true,
      validate: {
        validator: function (v) {
          if (!v) return true;
          return /^(https?:\/\/)?([a-zA-Z0-9.-]+)\.([a-zA-Z]{2,})([/a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=-]*)*\/?$/i.test(v);
        },
        message: 'Please provide a valid Instagram profile link',
      },
    },
    linkedin: {
      type: String,
      trim: true,
      validate: {
        validator: function (v) {
          if (!v) return true;
          return /^(https?:\/\/)?([a-zA-Z0-9.-]+)\.([a-zA-Z]{2,})([/a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=-]*)*\/?$/i.test(v);
        },
        message: 'Please provide a valid LinkedIn profile link',
      },
    },
    youtube: {
      type: String,
      trim: true,
      validate: {
        validator: function (v) {
          if (!v) return true;
          return /^(https?:\/\/)?([a-zA-Z0-9.-]+)\.([a-zA-Z]{2,})([/a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=-]*)*\/?$/i.test(v);
        },
        message: 'Please provide a valid YouTube channel URL',
      },
    },
    active: { type: Number, enum: [0, 1], default: 1 },
    backend: Number,
    gender: {
      type: String,
      set: function (v) {
        if (v === 1 || v === '1' || String(v).toLowerCase() === 'male') return 'Male';
        if (v === 2 || v === '2' || String(v).toLowerCase() === 'female') return 'Female';
        if (v === 0 || v === '0' || String(v).toLowerCase() === 'other') return 'Other';
        if (!v || v === 'null' || v === 'undefined') return 'Male';
        return v;
      },
      enum: {
        values: ['Male', 'Female', 'Other', '', null],
        message: '{VALUE} is not a valid gender option',
      },
      default: 'Male',
    },
    login_time: { type: Date },
    logout_time: { type: Date },
    last_login_time: { type: Date },
    last_session_date: { type: String }, // Format: YYYY-MM-DD
    session_expires_at: { type: Date },
    google_id: { type: String, index: true },
    auth_provider: { type: String, enum: ['local', 'google'], default: 'local' },
    registration_path: { type: String, trim: true, default: '/' },
    is_phone_verified: { type: Boolean, default: false },
    otp: String,
    otp_expires_at: Date,
    phone_verified_at: String,
    email_verified_at: String,
    remember_token: String,
    email_token: String,
    phone_token: String,
    created_at: String,
    updated_at: String,
    deleted_at: String,
  },
  { timestamps: true, strict: false }
);

userSchema.pre('validate', function () {
  if (this.gender !== undefined && this.gender !== null) {
    const g = String(this.gender).trim().toLowerCase();
    if (g === '1' || g === 'male') this.gender = 'Male';
    else if (g === '2' || g === 'female') this.gender = 'Female';
    else if (g === '0' || g === '3' || g === 'other') this.gender = 'Other';
    else if (!this.gender || g === 'null' || g === 'undefined') this.gender = 'Male';
  }
});

userSchema.pre('save', async function () {
  if (!this.isModified('password') || !this.password) return;
  // If already a bcrypt hash ($2a$, $2b$, or $2y$), do not re-hash
  if (/^\$2[aby]\$/.test(this.password)) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function (enteredPassword) {
  if (!this.password) return false;
  const hash = this.password.replace(/^\$2y\$/, '$2a$');
  return await bcrypt.compare(enteredPassword, hash);
};

userSchema.methods.generateAuthToken = function (customExpiresIn = null) {
  // If custom expiry is not provided, calculate seconds remaining until 12:00 AM IST midnight
  let expiresIn = customExpiresIn;
  if (!expiresIn) {
    if (process.env.JWT_EXPIRES_AT_MIDNIGHT === 'false') {
      expiresIn = process.env.JWT_EXPIRES_IN || '7d';
    } else {
      expiresIn = getSecondsUntilMidnight(); // In seconds until 12:00 AM IST
    }
  }

  return jwt.sign({ id: this._id, role: this.role }, process.env.JWT_SECRET || 'your_super_secret_jwt_key_change_in_production', {
    expiresIn,
  });
};

const User = mongoose.model('User', userSchema);
export default User;
