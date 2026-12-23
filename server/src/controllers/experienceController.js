import SpaService from '../models/SpaService.js';
import Activity from '../models/Activity.js';
import Destination from '../models/Destination.js';
import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { buildMeta, parsePagination, sendSuccess } from '../utils/response.js';
import { uniqueSlug } from '../utils/slugify.js';
import { getServiceAvailability } from '../services/availabilityService.js';

const resolveDestination = async (value) => {
  if (!value) return null;
  if (String(value).match(/^[a-f\d]{24}$/i)) return Destination.findById(value);
  return Destination.findOne({ slug: String(value).toLowerCase() });
};

const mapService = (doc, serviceType) => {
  const raw = doc.toObject ? doc.toObject() : doc;
  return {
    ...raw,
    serviceType,
    title: raw.name,
    duration:
      raw.durationMinutes >= 1440
        ? `${Math.ceil(raw.durationMinutes / 1440)} days`
        : raw.durationMinutes >= 60
        ? `${Math.floor(raw.durationMinutes / 60)} hr${raw.durationMinutes % 60 ? ` ${raw.durationMinutes % 60} min` : ''}`
        : `${raw.durationMinutes} minutes`,
    priceFormatted: `PKR ${Number(raw.price || 0).toLocaleString()}`,
  };
};

const buildFilter = (query) => {
  const filter = { isActive: true };
  if (query.category) filter.category = query.category;
  if (query.resort) filter.resort = query.resort;
  if (query.maxPrice) filter.price = { $lte: Number(query.maxPrice) };
  if (query.minPrice) filter.price = { ...(filter.price || {}), $gte: Number(query.minPrice) };
  if (query.minRating) filter.ratingAverage = { $gte: Number(query.minRating) };
  if (query.featured === 'true') filter.featured = true;
  if (query.q) {
    const regex = new RegExp(query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { description: regex }, { location: regex }, { category: regex }];
  }
  return filter;
};

const SORTS = {
  'price-asc': { price: 1, name: 1 },
  'price-desc': { price: -1, name: 1 },
  rating: { ratingAverage: -1, name: 1 },
  duration: { durationMinutes: 1, name: 1 },
};
const sortFor = (query) =>
  Object.hasOwn(SORTS, String(query.sort)) ? SORTS[query.sort] : { featured: -1, ratingAverage: -1, name: 1 };

export const listExperiences = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = buildFilter(req.query);
  if (req.query.destination) {
    const destination = await resolveDestination(req.query.destination);
    if (!destination) throw new ApiError(404, 'Destination not found.');
    filter.destination = destination._id;
  }
  const [spas, activities] = await Promise.all([
    SpaService.find(filter).populate('destination', 'name slug country').populate('resort', 'name slug'),
    Activity.find(filter).populate('destination', 'name slug country').populate('resort', 'name slug'),
  ]);
  const combined = [
    ...spas.map((doc) => mapService(doc, 'spa')),
    ...activities.map((doc) => mapService(doc, 'activity')),
  ];
  const sort = req.query.sort;
  combined.sort((a, b) => {
    if (sort === 'price-asc') return a.price - b.price;
    if (sort === 'price-desc') return b.price - a.price;
    if (sort === 'rating') return b.ratingAverage - a.ratingAverage;
    if (sort === 'duration') return a.durationMinutes - b.durationMinutes;
    return Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name);
  });
  const total = combined.length;
  const paged = combined.slice(skip, skip + limit);
  sendSuccess(res, paged, 'Experiences loaded.', 200, buildMeta({ page, limit, total }));
});

export const listSpas = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = buildFilter({ ...req.query, category: req.query.category || undefined });
  if (req.query.destination) {
    const destination = await resolveDestination(req.query.destination);
    if (destination) filter.destination = destination._id;
  }
  const [items, total] = await Promise.all([
    SpaService.find(filter).populate('destination', 'name slug country').populate('resort', 'name slug').sort(sortFor(req.query)).skip(skip).limit(limit),
    SpaService.countDocuments(filter),
  ]);
  sendSuccess(res, items.map((item) => mapService(item, 'spa')), 'Spa services loaded.', 200, buildMeta({ page, limit, total }));
});

export const listActivities = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = buildFilter(req.query);
  if (req.query.destination) {
    const destination = await resolveDestination(req.query.destination);
    if (destination) filter.destination = destination._id;
  }
  const [items, total] = await Promise.all([
    Activity.find(filter).populate('destination', 'name slug country').populate('resort', 'name slug').sort(sortFor(req.query)).skip(skip).limit(limit),
    Activity.countDocuments(filter),
  ]);
  sendSuccess(res, items.map((item) => mapService(item, 'activity')), 'Activities loaded.', 200, buildMeta({ page, limit, total }));
});

const getBySlugOrId = async (Model, idOrSlug, extraFilter = {}) => {
  const query = idOrSlug.match(/^[a-f\d]{24}$/i) ? { _id: idOrSlug } : { slug: idOrSlug.toLowerCase() };
  return Model.findOne({ ...query, ...extraFilter })
    .populate('destination', 'name slug country region coordinates')
    .populate('resort', 'name slug destination pricePerNight');
};

export const getSpa = asyncHandler(async (req, res) => {
  const spa = await getBySlugOrId(SpaService, req.params.idOrSlug, { isActive: true });
  if (!spa) throw new ApiError(404, 'Spa treatment not found.');
  const reviews = await Review.find({ targetType: 'SpaService', target: spa._id, isVisible: true })
    .populate('user', 'name avatar')
    .sort({ createdAt: -1 });
  const related = await SpaService.find({
    _id: { $ne: spa._id },
    isActive: true,
    category: spa.category,
  }).limit(3);
  sendSuccess(res, { service: mapService(spa, 'spa'), reviews, related: related.map((r) => mapService(r, 'spa')) }, 'Spa treatment loaded.');
});

export const getActivity = asyncHandler(async (req, res) => {
  const activity = await getBySlugOrId(Activity, req.params.idOrSlug, { isActive: true });
  if (!activity) throw new ApiError(404, 'Activity not found.');
  const reviews = await Review.find({ targetType: 'Activity', target: activity._id, isVisible: true })
    .populate('user', 'name avatar')
    .sort({ createdAt: -1 });
  const related = await Activity.find({
    _id: { $ne: activity._id },
    isActive: true,
    category: activity.category,
  }).limit(3);
  sendSuccess(res, { service: mapService(activity, 'activity'), reviews, related: related.map((r) => mapService(r, 'activity')) }, 'Activity loaded.');
});

export const getSpaAvailability = asyncHandler(async (req, res) => {
  const spa = await SpaService.findById(req.params.id);
  if (!spa || !spa.isActive) throw new ApiError(404, 'Spa treatment not found.');
  const availability = await getServiceAvailability(spa, req.query.date);
  sendSuccess(res, availability, 'Availability loaded.');
});

export const getActivityAvailability = asyncHandler(async (req, res) => {
  const activity = await Activity.findById(req.params.id);
  if (!activity || !activity.isActive) throw new ApiError(404, 'Activity not found.');
  const availability = await getServiceAvailability(activity, req.query.date);
  sendSuccess(res, availability, 'Availability loaded.');
});

// ---------- Admin CRUD ----------
export const createSpa = asyncHandler(async (req, res) => {
  const slug = await uniqueSlug(SpaService, req.body.slug || req.body.name);
  const spa = await SpaService.create({ ...req.body, slug });
  sendSuccess(res, spa, 'Spa treatment created.', 201);
});

export const updateSpa = asyncHandler(async (req, res) => {
  const spa = await SpaService.findById(req.params.id);
  if (!spa) throw new ApiError(404, 'Spa treatment not found.');
  Object.assign(spa, req.body);
  if (req.body.slug === undefined && req.body.name) spa.slug = await uniqueSlug(SpaService, req.body.name, spa._id);
  else if (req.body.slug) spa.slug = await uniqueSlug(SpaService, req.body.slug, spa._id);
  await spa.save();
  sendSuccess(res, spa, 'Spa treatment updated.');
});

export const deleteSpa = asyncHandler(async (req, res) => {
  const spa = await SpaService.findById(req.params.id);
  if (!spa) throw new ApiError(404, 'Spa treatment not found.');
  const bookings = await Booking.countDocuments({ serviceModel: 'SpaService', service: spa._id });
  if (bookings > 0) throw new ApiError(409, 'This treatment has bookings and cannot be deleted. Deactivate it instead.');
  await spa.deleteOne();
  sendSuccess(res, null, 'Spa treatment deleted.');
});

export const createActivity = asyncHandler(async (req, res) => {
  const slug = await uniqueSlug(Activity, req.body.slug || req.body.name);
  const activity = await Activity.create({ ...req.body, slug });
  sendSuccess(res, activity, 'Activity created.', 201);
});

export const updateActivity = asyncHandler(async (req, res) => {
  const activity = await Activity.findById(req.params.id);
  if (!activity) throw new ApiError(404, 'Activity not found.');
  Object.assign(activity, req.body);
  if (req.body.slug === undefined && req.body.name) activity.slug = await uniqueSlug(Activity, req.body.name, activity._id);
  else if (req.body.slug) activity.slug = await uniqueSlug(Activity, req.body.slug, activity._id);
  await activity.save();
  sendSuccess(res, activity, 'Activity updated.');
});

export const deleteActivity = asyncHandler(async (req, res) => {
  const activity = await Activity.findById(req.params.id);
  if (!activity) throw new ApiError(404, 'Activity not found.');
  const bookings = await Booking.countDocuments({ serviceModel: 'Activity', service: activity._id });
  if (bookings > 0) throw new ApiError(409, 'This activity has bookings and cannot be deleted. Deactivate it instead.');
  await activity.deleteOne();
  sendSuccess(res, null, 'Activity deleted.');
});

export const listSpasAdmin = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const [items, total] = await Promise.all([
    SpaService.find().populate('destination', 'name slug').populate('resort', 'name slug').sort({ createdAt: -1 }).skip(skip).limit(limit),
    SpaService.countDocuments(),
  ]);
  sendSuccess(res, items, 'Spa services loaded.', 200, buildMeta({ page, limit, total }));
});

export const listActivitiesAdmin = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const [items, total] = await Promise.all([
    Activity.find().populate('destination', 'name slug').populate('resort', 'name slug').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Activity.countDocuments(),
  ]);
  sendSuccess(res, items, 'Activities loaded.', 200, buildMeta({ page, limit, total }));
});
