import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    targetType: {
      type: String,
      enum: ['Resort', 'SpaService', 'Activity', 'Destination', 'Place', 'Trip'],
      required: true,
      index: true,
    },
    target: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'targetType',
      required: true,
      index: true,
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, default: '', maxlength: 140 },
    body: { type: String, required: true, maxlength: 3000 },
    visitDate: { type: Date },
    isVisible: { type: Boolean, default: true },
  },
  { timestamps: true }
);

reviewSchema.index({ user: 1, targetType: 1, target: 1 }, { unique: true });

// Lists the visible reviews for one resort/service/place, newest first.
reviewSchema.index({ targetType: 1, target: 1, isVisible: 1, createdAt: -1 });

export default mongoose.model('Review', reviewSchema);
