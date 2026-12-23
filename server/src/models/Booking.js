import mongoose from 'mongoose';

// Optional HH:MM (24-hour) time. Empty string means "not set".
const OPTIONAL_TIME = [/^$|^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:MM'];

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    trip: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', index: true },
    type: {
      type: String,
      enum: ['spa', 'activity', 'resort', 'external'],
      required: true,
      index: true,
    },
    provider: { type: String, required: true, trim: true, default: 'Voyager' },
    serviceModel: { type: String, enum: ['SpaService', 'Activity', 'Resort', ''], default: '' },
    service: { type: mongoose.Schema.Types.ObjectId, refPath: 'serviceModel' },
    serviceName: { type: String, required: true, trim: true },
    destination: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination' },
    date: { type: Date, required: true, index: true },
    endDate: {
      type: Date,
      validate: {
        // Only checked on document save; `this` is the booking there. Query updates skip it.
        validator(value) {
          if (!value || !(this instanceof mongoose.Document) || !this.date) return true;
          return value >= this.date;
        },
        message: 'The end date cannot be before the booking date.',
      },
    },
    // endTime may be earlier than startTime: resort stays run 14:00 to 11:00 and times wrap past midnight.
    startTime: { type: String, default: '', match: OPTIONAL_TIME },
    endTime: { type: String, default: '', match: OPTIONAL_TIME },
    guests: { type: Number, default: 1, min: 1, max: 20 },
    // Rooms reserved by a resort stay; other booking types keep the default.
    rooms: { type: Number, default: 1, min: 1 },
    totalCost: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'PKR' },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'completed'],
      default: 'pending',
      index: true,
    },
    referenceNumber: { type: String, default: '', trim: true, maxlength: 120 },
    externalUrl: { type: String, default: '' },
    notes: { type: String, default: '', maxlength: 2000 },
    cancellationReason: { type: String, default: '', maxlength: 1000 },
    itineraryItem: { type: mongoose.Schema.Types.ObjectId, ref: 'ItineraryItem' },
    cancelledAt: { type: Date },
  },
  { timestamps: true }
);

bookingSchema.index({ serviceModel: 1, service: 1, date: 1, startTime: 1, status: 1 });
bookingSchema.index({ user: 1, date: 1 });

// Admin booking list, newest first.
bookingSchema.index({ createdAt: -1 });

export default mongoose.model('Booking', bookingSchema);
