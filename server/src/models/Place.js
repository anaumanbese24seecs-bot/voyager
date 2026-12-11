import mongoose from 'mongoose';

// The "open now" check parses these as HH:MM. The free-text openingHours field (e.g. from OpenStreetMap) is not checked.
const TIME = [/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must be HH:MM'];

const openingHoursSchema = new mongoose.Schema(
  {
    dayOfWeek: { type: Number, min: 0, max: 6, required: true },
    opens: { type: String, required: true, match: TIME },
    closes: { type: String, required: true, match: TIME },
    closed: { type: Boolean, default: false },
  },
  { _id: false }
);

const placeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, default: '' },
    category: {
      type: String,
      enum: ['restaurant', 'cafe', 'attraction', 'park', 'hiking', 'amusement', 'other'],
      required: true,
      index: true,
    },
    destination: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination', index: true },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    address: { type: String, default: '' },
    website: { type: String, default: '' },
    phone: { type: String, default: '' },
    cuisine: { type: [String], default: [] },
    dietary: { type: [String], default: [] },
    averageCost: { type: Number, default: null, min: 0 },
    priceLevel: { type: Number, default: null, min: 1, max: 4 },
    ratingValue: { type: Number, default: null, min: 0, max: 5 },
    ratingCount: { type: Number, default: null, min: 0 },
    openingHours: { type: String, default: '' },
    openingHoursSpecification: { type: [openingHoursSchema], default: [] },
    image: { type: String, default: '' },
    description: { type: String, default: '', maxlength: 3000 },
    source: { type: String, enum: ['demo', 'openstreetmap'], default: 'demo' },
    externalId: { type: String, default: '' },
    isDemo: { type: Boolean, default: false },
    savedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

placeSchema.index({ name: 'text', address: 'text', description: 'text' });
placeSchema.index({ source: 1, externalId: 1 });

// Finds an already-saved OpenStreetMap place by its external id.
placeSchema.index({ externalId: 1 });

export default mongoose.model('Place', placeSchema);
