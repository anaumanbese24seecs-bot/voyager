import mongoose from 'mongoose';

const departureEstimateSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    trip: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: true, index: true },
    itineraryItem: { type: mongoose.Schema.Types.ObjectId, ref: 'ItineraryItem', required: true },
    leaveAt: { type: Date, required: true },
    previousLeaveAt: { type: Date },
    routeMinutes: { type: Number, required: true, min: 0 },
    trafficDelayMinutes: { type: Number, default: 0, min: 0 },
    bufferMinutes: { type: Number, default: 0, min: 0 },
    source: { type: String, required: true },
    liveTraffic: { type: Boolean, default: false },
    weatherProbability: { type: Number, default: 0, min: 0, max: 100 },
    weatherDescription: { type: String, default: '' },
    lastCheckedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

departureEstimateSchema.index({ user: 1, itineraryItem: 1 }, { unique: true });

export default mongoose.model('DepartureEstimate', departureEstimateSchema);
