import mongoose from 'mongoose';

const itineraryItemSchema = new mongoose.Schema(
  {
    trip: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: Date, required: true, index: true },
    startTime: { type: String, required: true, match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:MM'] },
    // Optional; may be earlier than startTime when an item runs past midnight.
    endTime: { type: String, default: '', match: [/^$|^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:MM'] },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    type: {
      type: String,
      enum: ['spa', 'activity', 'resort', 'restaurant', 'place', 'transport', 'external', 'note'],
      default: 'activity',
      index: true,
    },
    location: {
      name: { type: String, default: '' },
      address: { type: String, default: '' },
      coordinates: {
        lat: { type: Number, default: null },
        lng: { type: Number, default: null },
      },
    },
    estimatedCost: { type: Number, default: 0, min: 0 },
    expenseCategory: {
      type: String,
      enum: ['accommodation', 'spa', 'activity', 'restaurant', 'transportation', 'other'],
      default: 'other',
    },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
    status: {
      type: String,
      enum: ['planned', 'pending', 'confirmed', 'cancelled', 'completed'],
      default: 'planned',
      index: true,
    },
    notes: { type: String, default: '', maxlength: 2000 },
    sourceId: { type: mongoose.Schema.Types.ObjectId },
    sourceModel: { type: String, enum: ['SpaService', 'Activity', 'Resort', 'Place', 'Booking', ''], default: '' },
    isExternal: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

itineraryItemSchema.index({ trip: 1, date: 1, startTime: 1 });

export default mongoose.model('ItineraryItem', itineraryItemSchema);
