import mongoose from 'mongoose';

const channelSchema = new mongoose.Schema(
  {
    channel: {
      type: String,
      enum: ['inApp', 'email', 'calendar', 'whatsapp', 'browserPush'],
      required: true,
    },
    status: { type: String, enum: ['pending', 'sent', 'ready', 'skipped', 'failed'], default: 'pending' },
    sentAt: { type: Date },
    lastAttemptAt: { type: Date },
    attempts: { type: Number, default: 0, min: 0 },
    detail: { type: String, default: '' },
  },
  { _id: false }
);

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: {
      type: String,
      enum: [
        'booking_reminder',
        'itinerary_reminder',
        'departure_reminder',
        'departure_change',
        'booking_update',
        'system',
      ],
      required: true,
      index: true,
    },
    title: { type: String, required: true, maxlength: 180 },
    body: { type: String, required: true, maxlength: 1200 },
    relatedBooking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
    relatedTrip: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip' },
    relatedItineraryItem: { type: mongoose.Schema.Types.ObjectId, ref: 'ItineraryItem' },
    scheduledFor: { type: Date, required: true, index: true },
    channels: { type: [channelSchema], default: [] },
    readAt: { type: Date, default: null },
    dismissedAt: { type: Date, default: null },
    dedupeKey: { type: String, required: true, unique: true },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, scheduledFor: -1 });
notificationSchema.index({ scheduledFor: 1, 'channels.channel': 1, 'channels.status': 1 });

// Unread count and mark-as-read for one user.
notificationSchema.index({ user: 1, readAt: 1 });

export default mongoose.model('Notification', notificationSchema);
