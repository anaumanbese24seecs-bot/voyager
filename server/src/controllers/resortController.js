import Resort from '../models/Resort.js';
import Destination from '../models/Destination.js';
import SpaService from '../models/SpaService.js';
import Activity from '../models/Activity.js';
import Review from '../models/Review.js';
import Booking from '../models/Booking.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { buildMeta, parsePagination, sendSuccess } from '../utils/response.js';
import { uniqueSlug } from '../utils/slugify.js';
import { getResortAvailability as calculateResortAvailability } from '../services/availabilityService.js';

const resolveDestination = async (value) => {
  if (!value) return null;
  if (String(value).match(/^[a-f\d]{24}$/i)) return Destination.findById(value);
  return Destination.findOne({ slug: String(value).toLowerCase() });
};

export const listResorts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { published: true };
  if (req.query.destination) {
    const destination = await resolveDestination(req.query.destination);
    if (!destination) throw new ApiError(404, 'Destination not found.');
    filter.destination = destination._id;
  }
  if (req.query.q) {
    const regex = new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { description: regex }, { address: regex }];
  }
  if (req.query.minPrice) filter.pricePerNight = { $gte: Number(req.query.minPrice) };
  if (req.query.maxPrice) {
    filter.pricePerNight = { ...(filter.pricePerNight || {}), $lte: Number(req.query.maxPrice) };
  }
  if (req.query.amenity) filter.amenities = { $in: [new RegExp(`^${req.query.amenity}$`, 'i')] };
  if (req.query.rating) filter.ratingAverage = { $gte: Number(req.query.rating) };
  if (req.query.featured === 'true') filter.featured = true;

  const sort = req.query.sort === 'price-desc' ? { pricePerNight: -1 } : req.query.sort === 'rating' ? { ratingAverage: -1 } : req.query.sort === 'price-asc' ? { pricePerNight: 1 } : { featured: -1, ratingAverage: -1 };
  const [items, total] = await Promise.all([
    Resort.find(filter).populate('destination', 'name slug country').sort(sort).skip(skip).limit(limit),
    Resort.countDocuments(filter),
  ]);
  sendSuccess(res, items, 'Resorts loaded.', 200, buildMeta({ page, limit, total }));
});

export const getResort = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = idOrSlug.match(/^[a-f\d]{24}$/i) ? { _id: idOrSlug } : { slug: idOrSlug.toLowerCase() };
  const resort = await Resort.findOne({ ...query, published: true }).populate(
    'destination',
    'name slug country region coordinates'
  );
  if (!resort) throw new ApiError(404, 'Resort not found.');
  const [spas, activities, reviews] = await Promise.all([
    SpaService.find({ resort: resort._id, isActive: true }).limit(8),
    Activity.find({ resort: resort._id, isActive: true }).limit(8),
    Review.find({ targetType: 'Resort', target: resort._id, isVisible: true })
      .populate('user', 'name avatar')
      .sort({ createdAt: -1 })
      .limit(20),
  ]);
  sendSuccess(res, { resort, spas, activities, reviews }, 'Resort loaded.');
});

export const getResortAvailability = asyncHandler(async (req, res) => {
  const resort = await Resort.findOne({
    ...(req.params.id.match(/^[a-f\d]{24}$/i) ? { _id: req.params.id } : { slug: req.params.id.toLowerCase() }),
    published: true,
  });
  if (!resort) throw new ApiError(404, 'Resort not found.');
  const availability = await calculateResortAvailability(resort, req.query.checkIn, req.query.checkOut);
  sendSuccess(res, availability, 'Resort availability loaded.');
});

export const createResort = asyncHandler(async (req, res) => {
  const slug = await uniqueSlug(Resort, req.body.slug || req.body.name);
  const resort = await Resort.create({ ...req.body, slug });
  sendSuccess(res, resort, 'Resort created.', 201);
});

export const updateResort = asyncHandler(async (req, res) => {
  const resort = await Resort.findById(req.params.id);
  if (!resort) throw new ApiError(404, 'Resort not found.');
  Object.assign(resort, req.body);
  if (req.body.slug === undefined && req.body.name) {
    resort.slug = await uniqueSlug(Resort, req.body.name, resort._id);
  } else if (req.body.slug) {
    resort.slug = await uniqueSlug(Resort, req.body.slug, resort._id);
  }
  await resort.save();
  sendSuccess(res, resort, 'Resort updated.');
});

export const deleteResort = asyncHandler(async (req, res) => {
  const resort = await Resort.findById(req.params.id);
  if (!resort) throw new ApiError(404, 'Resort not found.');
  const [services, activities, bookings] = await Promise.all([
    SpaService.countDocuments({ resort: resort._id }),
    Activity.countDocuments({ resort: resort._id }),
    Booking.countDocuments({ serviceModel: 'Resort', service: resort._id }),
  ]);
  if (services + activities + bookings > 0) {
    throw new ApiError(409, 'This resort is referenced by services, activities or bookings and cannot be deleted.');
  }
  await resort.deleteOne();
  sendSuccess(res, null, 'Resort deleted.');
});

export const listAllResortsAdmin = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const [items, total] = await Promise.all([
    Resort.find().populate('destination', 'name slug').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Resort.countDocuments(),
  ]);
  sendSuccess(res, items, 'Resorts loaded.', 200, buildMeta({ page, limit, total }));
});
