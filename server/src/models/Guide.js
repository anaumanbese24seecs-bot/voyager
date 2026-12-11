import mongoose from 'mongoose';

const guideSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    excerpt: { type: String, required: true, maxlength: 400 },
    content: { type: String, required: true },
    coverImage: { type: String, default: '' },
    destination: { type: mongoose.Schema.Types.ObjectId, ref: 'Destination', index: true },
    author: { type: String, default: 'Voyager Journal' },
    tags: { type: [String], default: [] },
    readMinutes: { type: Number, default: 5 },
    published: { type: Boolean, default: true, index: true },
    publishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

guideSchema.index({ title: 'text', excerpt: 'text', content: 'text' });

// Published guides, newest first.
guideSchema.index({ published: 1, publishedAt: -1 });

export default mongoose.model('Guide', guideSchema);
