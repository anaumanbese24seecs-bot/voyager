import Review from '../models/Review.js';
import Resort from '../models/Resort.js';
import SpaService from '../models/SpaService.js';
import Activity from '../models/Activity.js';
import Destination from '../models/Destination.js';
import Place from '../models/Place.js';
import Trip from '../models/Trip.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { buildMeta, parsePagination, sendSuccess } from '../utils/response.js';
import { recalculateTargetRating } from '../services/ratingService.js';

const TARGET_MODELS = {
  Resort,
  SpaService,
  Activity,
  Destination,
  Place,
  Trip,
};

const ensureTarget = async (targetType, targetId, user) => {
  const Model = TARGET_MODELS[targetType];
  if (!Model) throw new ApiError(422, 'Invalid review target type.');
  const target = await Model.findById(targetId);
  if (!target) throw new ApiError(404, 'The item you are reviewing was not found.');
  if (targetType === 'Trip' && String(target.user) !== String(user._id)) {
    throw new ApiError(403, 'You can only review your own trips.');
  }
  return target;
};

export const listReviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { isVisible: true };
  if (req.query.targetType) filter.targetType = req.query.targetType;
  if (req.query.targetId) filter.target = req.query.targetId;
  if (req.query.userId) filter.user = req.query.userId;
  const [items, total] = await Promise.all([
    Review.find(filter)
      .populate('user', 'name avatar')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments(filter),
  ]);
  sendSuccess(res, items, 'Reviews loaded.', 200, buildMeta({ page, limit, total }));
});

export const myReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ user: req.user._id }).sort({ createdAt: -1 });
  sendSuccess(res, reviews, 'Your reviews loaded.');
});

export const createReview = asyncHandler(async (req, res) => {
  const { targetType, targetId, rating, title = '', body, visitDate } = req.body;
  await ensureTarget(targetType, targetId, req.user);
  const existing = await Review.findOne({ user: req.user._id, targetType, target: targetId });
  if (existing) {
    throw new ApiError(409, 'You have already reviewed this experience. Edit your existing review instead.');
  }
  const review = await Review.create({
    user: req.user._id,
    targetType,
    target: targetId,
    rating: Number(rating),
    title,
    body,
    visitDate: visitDate || undefined,
  });
  await recalculateTargetRating(targetType, targetId);
  const populated = await Review.findById(review._id).populate('user', 'name avatar');
  sendSuccess(res, populated, 'Thank you — your review has been published.', 201);
});

export const updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found.');
  if (String(review.user) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only edit your own review.');
  }
  ['rating', 'title', 'body', 'visitDate'].forEach((field) => {
    if (req.body[field] !== undefined) review[field] = req.body[field];
  });
  await review.save();
  await recalculateTargetRating(review.targetType, review.target);
  const populated = await Review.findById(review._id).populate('user', 'name avatar');
  sendSuccess(res, populated, 'Your review has been updated.');
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found.');
  if (String(review.user) !== String(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only delete your own review.');
  }
  const { targetType, target } = review;
  await review.deleteOne();
  await recalculateTargetRating(targetType, target);
  sendSuccess(res, null, 'Review deleted.');
});

export const listAllReviewsAdmin = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.targetType) filter.targetType = req.query.targetType;
  if (req.query.rating) filter.rating = Number(req.query.rating);
  const [items, total] = await Promise.all([
    Review.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments(filter),
  ]);
  sendSuccess(res, items, 'Reviews loaded.', 200, buildMeta({ page, limit, total }));
});
