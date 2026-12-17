import mongoose from 'mongoose';

const popupLogSchema = new mongoose.Schema(
  {
    ip: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    date: {
      type: String, // 'YYYY-MM-DD' in Asia/Kolkata
      required: true,
      index: true,
    },
    type: {
      type: String,
      default: 'internal_link_modal',
      index: true,
    },
    unlocked_at: {
      type: Date,
      default: Date.now,
    },
    expires_at: {
      type: Date,
      required: true,
      index: { expires: 0 }, // TTL index auto-deletes expired records after midnight
    },
  },
  { timestamps: true }
);

popupLogSchema.index({ ip: 1, date: 1, type: 1 }, { unique: true });

const PopupLog = mongoose.models.PopupLog || mongoose.model('PopupLog', popupLogSchema, 'popup_logs');

export default PopupLog;

