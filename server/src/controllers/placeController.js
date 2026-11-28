import Place from '../models/Place.js';
import Destination from '../models/Destination.js';
import User from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { buildMeta, parsePagination, sendSuccess } from '../utils/response.js';
import { getNearbyPlaces, ALL_CATEGORIES } from '../services/placesService.js';
import { uniqueSlug } from '../utils/slugify.js';

const parseList = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value.flatMap((v) => String(v).split(',')).map((v) => v.trim()).filter(Boolean);
  return String(value).split(',').map((v) => v.trim()).filter(Boolean);
};

const minutesFromTime = (time) => {
  const [h, m] = String(time || '00:00').split(':').map(Number);
  return h * 60 + (m || 0);
};

const isOpenNow = (place, now = new Date()) => {
  if (!place.openingHoursSpecification?.length) return null;
  const spec = place.openingHoursSpecification.find((row) => row.dayOfWeek === now.getDay());
  if (!spec || spec.closed) return false;
  const minutes = now.getHours() * 60 + now.getMinutes();
  const open = minutesFromTime(spec.opens);
  let close = minutesFromTime(spec.closes);
  if (close <= open) close += 24 * 60;
  return minutes >= open && minutes <= close;
};

const applyFilters = (places, query) => {
  let out = places;
  if (query.category) {
    const categories = parseList(query.category);
    if (categories.length) out = out.filter((p) => categories.includes(p.category));
  }
  if (query.maxCost) {
    out = out.filter((p) => p.averageCost !== null && p.averageCost !== undefined && p.averageCost <= Number(query.maxCost));
  }
  if (query.minRating) {
    out = out.filter((p) => p.ratingValue !== null && p.ratingValue !== undefined && p.ratingValue >= Number(query.minRating));
  }
  const cuisine = parseList(query.cuisine);
  if (cuisine.length) {
    out = out.filter((p) =>
      cuisine.some((c) => (p.cuisine || []).some((value) => value.toLowerCase().includes(c.toLowerCase())))
    );
  }
  const dietary = parseList(query.dietary);
  if (dietary.length) {
    out = out.filter((p) =>
      dietary.every((d) => (p.dietary || []).some((value) => value.toLowerCase() === d.toLowerCase()))
    );
  }
  if (query.openNow === 'true') {
    out = out.filter((p) => isOpenNow(p) === true);
  }
  if (query.search) {
    const regex = new RegExp(query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    out = out.filter((p) => regex.test(p.name) || regex.test(p.address || ''));
  }
  const sort = query.sort;
  if (sort === 'rating') out = [...out].sort((a, b) => (b.ratingValue || 0) - (a.ratingValue || 0));
  else if (sort === 'price-asc') out = [...out].sort((a, b) => (a.averageCost || 1e12) - (b.averageCost || 1e12));
  else if (sort === 'price-desc') out = [...out].sort((a, b) => (b.averageCost || 0) - (a.averageCost || 0));
  else out = [...out].sort((a, b) => (a.distanceKm || 0) - (b.distanceKm || 0));
  return out.map((p) => ({ ...p, openNow: isOpenNow(p) }));
};

export const nearbyPlaces = asyncHandler(async (req, res) => {
  let lat = Number(req.query.lat);
  let lng = Number(req.query.lng);
  let destination = null;
  if (req.query.destination) {
    destination = String(req.query.destination).match(/^[a-f\d]{24}$/i)
      ? await Destination.findById(req.query.destination)
      : await Destination.findOne({ slug: String(req.query.destination).toLowerCase() });
    if (destination && (!Number.isFinite(lat) || !Number.isFinite(lng))) {
      lat = destination.coordinates.lat;
      lng = destination.coordinates.lng;
    }
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new ApiError(422, 'Provide a latitude and longitude, or a destination.');
  }
  const categories = parseList(req.query.categories || req.query.category).filter((c) =>
    ALL_CATEGORIES.includes(c)
  );
  const radiusKm = Math.min(50, Math.max(0.5, Number(req.query.radiusKm) || 8));
  const result = await getNearbyPlaces({
    lat,
    lng,
    radiusKm,
    categories,
    destination: destination?._id,
    includeDemo: req.query.includeDemo !== 'false',
    live: req.query.live !== 'false',
  });
  const places = applyFilters(result.places, req.query);
  sendSuccess(res, places, 'Nearby places loaded.', 200, {
    ...result.meta,
    count: places.length,
    categories: ALL_CATEGORIES,
    filtersApplied: {
      maxCost: req.query.maxCost || null,
      minRating: req.query.minRating || null,
      cuisine: parseList(req.query.cuisine),
      dietary: parseList(req.query.dietary),
      openNow: req.query.openNow === 'true',
    },
  });
});

export const listPlaces = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.category) filter.category = { $in: parseList(req.query.category) };
  if (req.query.destination) filter.destination = req.query.destination;
  if (req.query.source) filter.source = req.query.source;
  if (req.query.q) {
    const regex = new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { address: regex }, { description: regex }];
  }
  const [items, total] = await Promise.all([
    Place.find(filter).populate('destination', 'name slug').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Place.countDocuments(filter),
  ]);
  sendSuccess(res, items, 'Places loaded.', 200, buildMeta({ page, limit, total }));
});

export const getPlace = asyncHandler(async (req, res) => {
  const place = await Place.findById(req.params.id).populate('destination', 'name slug country');
  if (!place) throw new ApiError(404, 'Place not found.');
  sendSuccess(res, { place: { ...place.toObject(), openNow: isOpenNow(place) } }, 'Place loaded.');
});

export const savePlace = asyncHandler(async (req, res) => {
  const payload = req.body.place || req.body;
  let place = null;
  if (req.params.id) place = await Place.findById(req.params.id);
  if (!place && payload.externalId) place = await Place.findOne({ externalId: payload.externalId });
  if (!place && payload.name && payload.coordinates) {
    place = await Place.create({
      name: payload.name,
      category: payload.category || 'other',
      coordinates: payload.coordinates,
      address: payload.address || '',
      website: payload.website || '',
      phone: payload.phone || '',
      cuisine: payload.cuisine || [],
      dietary: payload.dietary || [],
      averageCost: payload.averageCost ?? null,
      ratingValue: payload.ratingValue ?? null,
      ratingCount: payload.ratingCount ?? null,
      openingHours: payload.openingHours || '',
      image: payload.image || '',
      description: payload.description || '',
      source: payload.source === 'openstreetmap' ? 'openstreetmap' : 'demo',
      externalId: payload.externalId || '',
      isDemo: Boolean(payload.isDemo),
      destination: payload.destination || null,
    });
  }
  if (!place) throw new ApiError(404, 'That place could not be found or saved.');
  await User.findByIdAndUpdate(req.user._id, { $addToSet: { savedPlaces: place._id } });
  await Place.findByIdAndUpdate(place._id, { $addToSet: { savedBy: req.user._id } });
  sendSuccess(res, { place }, 'Place saved to your journal.', 201);
});

export const unsavePlace = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { $pull: { savedPlaces: req.params.id } });
  await Place.findByIdAndUpdate(req.params.id, { $pull: { savedBy: req.user._id } });
  sendSuccess(res, null, 'Place removed from your saved places.');
});

export const savedPlaces = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate({
    path: 'savedPlaces',
    populate: { path: 'destination', select: 'name slug' },
  });
  sendSuccess(res, user.savedPlaces || [], 'Saved places loaded.');
});

export const createPlace = asyncHandler(async (req, res) => {
  const slug = await uniqueSlug(Place, req.body.slug || req.body.name);
  const place = await Place.create({ ...req.body, slug });
  sendSuccess(res, place, 'Place created.', 201);
});

export const updatePlace = asyncHandler(async (req, res) => {
  const place = await Place.findById(req.params.id);
  if (!place) throw new ApiError(404, 'Place not found.');
  const payload = { ...req.body };
  Object.assign(place, payload);
  await place.save();
  sendSuccess(res, place, 'Place updated.');
});

export const deletePlace = asyncHandler(async (req, res) => {
  const place = await Place.findById(req.params.id);
  if (!place) throw new ApiError(404, 'Place not found.');
  await User.updateMany({ savedPlaces: place._id }, { $pull: { savedPlaces: place._id } });
  await place.deleteOne();
  sendSuccess(res, null, 'Place deleted.');
});

export { isOpenNow };
