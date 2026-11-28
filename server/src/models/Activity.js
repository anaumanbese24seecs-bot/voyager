import mongoose from 'mongoose';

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
    slotTimes: { type: [String], default: ['08:00', '10:00', '16:00'] },
    availableDays: { type: [Number], default: [0, 1, 2, 3, 4, 5, 6] },
    capacityPerSlot: { type: Number, default: 8, min: 1 },
    blackoutDates: { type: [String], default: [] },
    featured: { type: Boolean, default: false, index: true },
    isActive: { type: Boolean, default: true, index: true },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

activitySchema.index({ name: 'text', description: 'text', location: 'text' });

export default mongoose.model('Activity', activitySchema);
