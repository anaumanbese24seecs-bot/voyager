import mongoose from 'mongoose';

// Outbox for non-secret emails. The unique dedupeKey stops the same event being emailed
// twice. Emails containing verification or reset links are never stored here.
const emailMessageSchema = new mongoose.Schema(
  {
    dedupeKey: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    to: { type: String, required: true, lowercase: true, trim: true },
    template: { type: String, required: true },
    data: { type: mongoose.Schema.Types.Mixed, default: {} },
    status: {
      type: String,
      enum: ['pending', 'sending', 'sent', 'failed', 'skipped'],
      default: 'pending',
    },
    attempts: { type: Number, default: 0, min: 0 },
    nextAttemptAt: { type: Date, default: Date.now },
    lockedAt: { type: Date },
    // "sent" and providerId are set only after Gmail accepts the message.
    sentAt: { type: Date },
    providerId: { type: String, default: '' },
    detail: { type: String, default: '', maxlength: 500 },
  },
  { timestamps: true }
);

emailMessageSchema.index({ status: 1, nextAttemptAt: 1 });

export default mongoose.model('EmailMessage', emailMessageSchema);
