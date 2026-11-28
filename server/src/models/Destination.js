import mongoose from 'mongoose';

const destinationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    country: { type: String, required: true, trim: true },
    region: { type: String, default: '', trim: true },
    tagline: { type: String, default: '', maxlength: 180 },
    description: { type: String, required: true, maxlength: 2000 },
    longDescription: { type: String, default: '', maxlength: 10000 },
    heroImage: { type: String, default: '' },
    gallery: { type: [String], default: [] },
    bestSeason: { type: String, default: '' },
    fromPricePKR: { type: Number, required: true, min: 0 },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    tags: { type: [String], default: [] },
    featured: { type: Boolean, default: false, index: true },
    published: { type: Boolean, default: true, index: true },
    ratingAverage: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

destinationSchema.index({ name: 'text', description: 'text', region: 'text', country: 'text' });

export default mongoose.model('Destination', destinationSchema);
