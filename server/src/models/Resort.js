import mongoose from 'mongoose';

// Booking code copies these straight into Booking.startTime/endTime, which must be HH:MM.
const TIME = [/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:MM'];

const resortSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    destination: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination', required: true, index: true },
    shortDescription: { type: String, default: '', maxlength: 300 },
    description: { type: String, required: true, maxlength: 8000 },
    address: { type: String, default: '' },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    images: { type: [String], default: [] },
    amenities: { type: [String], default: [] },
    pricePerNight: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'PKR' },
    roomsAvailable: { type: Number, default: 10, min: 0 },
    maxGuests: { type: Number, default: 2, min: 1 },
    checkInTime: { type: String, default: '14:00', match: TIME },
    checkOutTime: { type: String, default: '11:00', match: TIME },
    featured: { type: Boolean, default: false, index: true },
    published: { type: Boolean, default: true, index: true },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

resortSchema.index({ name: 'text', description: 'text', address: 'text' });

export default mongoose.model('Resort', resortSchema);
