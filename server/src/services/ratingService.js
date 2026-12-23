import mongoose from 'mongoose';
import Resort from '../models/Resort.js';
import SpaService from '../models/SpaService.js';
import Activity from '../models/Activity.js';
import Destination from '../models/Destination.js';
import Place from '../models/Place.js';
import Trip from '../models/Trip.js';

const RATING_MODELS = {
  Resort: { model: Resort, fields: ['ratingAverage', 'ratingCount'] },
  SpaService: { model: SpaService, fields: ['ratingAverage', 'ratingCount'] },
  Activity: { model: Activity, fields: ['ratingAverage', 'ratingCount'] },
  Destination: { model: Destination, fields: ['ratingAverage', 'ratingCount'] },
  Place: { model: Place, fields: ['ratingValue', 'ratingCount'] },
  Trip: { model: Trip, fields: ['ratingAverage', 'ratingCount'] },
};

export const recalculateTargetRating = async (targetType, targetId) => {
  const config = RATING_MODELS[targetType];
  if (!config) return;
  const Review = (await import('../models/Review.js')).default;
  const stats = await Review.aggregate([
    // aggregate() does not cast ids, so a string id from a request would match nothing.
    { $match: { targetType, target: new mongoose.Types.ObjectId(String(targetId)), isVisible: true } },
    { $group: { _id: '$target', average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const average = stats[0]?.average ? Math.round(stats[0].average * 10) / 10 : 0;
  const count = stats[0]?.count || 0;
  await config.model.findByIdAndUpdate(targetId, {
    [config.fields[0]]: average,
    [config.fields[1]]: count,
  });
};

export { RATING_MODELS };
