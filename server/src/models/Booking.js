import mongoose from 'mongoose';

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
    endDate: { type: Date },
    startTime: { type: String, default: '', match: [/^$|^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:MM'] },
    endTime: { type: String, default: '' },
    guests: { type: Number, default: 1, min: 1, max: 20 },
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

export default mongoose.model('Booking', bookingSchema);
