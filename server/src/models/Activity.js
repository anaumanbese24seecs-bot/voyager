import mongoose from 'mongoose';

// Availability code compares these values as exact strings, so "9:00" would never match "09:00".
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_ONLY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

const activitySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 140 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    category: { type: String, enum: ['Activity', 'Wellness', 'Dining', 'Outdoor'], default: 'Activity', index: true },
    description: { type: String, required: true, maxlength: 5000 },
    shortDescription: { type: String, default: '', maxlength: 300 },
    durationMinutes: { type: Number, required: true, min: 10 },
    price: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'PKR' },
    location: { type: String, required: true, trim: true },
    image: { type: String, default: '' },
    gallery: { type: [String], default: [] },
    includes: { type: [String], default: [] },
    difficulty: { type: String, enum: ['Easy', 'Moderate', 'Challenging', 'Not applicable'], default: 'Easy' },
    destination: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination', index: true },
    resort: { type: mongoose.Schema.Types.ObjectId, ref: 'Resort', index: true },
    coordinates: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    slotTimes: {
      type: [String],
      default: ['08:00', '10:00', '16:00'],
      validate: { validator: (list) => list.every((t) => TIME.test(t)), message: 'Each slot time must be HH:MM' },
    },
    availableDays: {
      type: [Number],
      default: [0, 1, 2, 3, 4, 5, 6],
      validate: {
        validator: (list) => list.every((d) => Number.isInteger(d) && d >= 0 && d <= 6),
        message: 'Available days must be whole numbers from 0 (Sunday) to 6 (Saturday)',
      },
    },
    capacityPerSlot: { type: Number, default: 8, min: 1 },
    blackoutDates: {
      type: [String],
      default: [],
      validate: { validator: (list) => list.every((d) => DATE_ONLY.test(d)), message: 'Blackout dates must be YYYY-MM-DD' },
    },
    featured: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

activitySchema.index({ name: 'text', description: 'text', location: 'text' });

export default mongoose.model('Activity', activitySchema);
