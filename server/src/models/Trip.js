import mongoose from 'mongoose';

const tripSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    destination: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination', required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    accommodation: {
      name: { type: String, default: '' },
      address: { type: String, default: '' },
      resort: { type: mongoose.Schema.Types.ObjectId, ref: 'Resort' },
      coordinates: {
        lat: { type: Number, default: null },
        lng: { type: Number, default: null },
      },
    },
    totalBudget: { type: Number, required: true, min: 0, default: 0 },
    currency: { type: String, default: 'PKR' },
    interests: { type: [String], default: [] },
    dietaryPreferences: { type: [String], default: [] },
    notes: { type: String, default: '', maxlength: 3000 },
    coverImage: { type: String, default: '' },
    status: {
      type: String,
      enum: ['planning', 'upcoming', 'active', 'completed', 'cancelled'],
      default: 'planning',
      index: true,
    },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

tripSchema.index({ user: 1, startDate: 1 });
tripSchema.pre('validate', function ensureDates(next) {
  if (this.startDate && this.endDate && this.endDate < this.startDate) {
    this.invalidate('endDate', 'End date must be on or after the start date.');
  }
  next();
});

export default mongoose.model('Trip', tripSchema);
