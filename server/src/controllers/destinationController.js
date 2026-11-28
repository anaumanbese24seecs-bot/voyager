import Destination from '../models/Destination.js';
import Resort from '../models/Resort.js';
import Guide from '../models/Guide.js';
import Review from '../models/Review.js';
import SpaService from '../models/SpaService.js';
import Activity from '../models/Activity.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { buildMeta, parsePagination, sendSuccess } from '../utils/response.js';
import { uniqueSlug } from '../utils/slugify.js';

const listFilter = (query) => {
  const filter = {};
  if (query.country) filter.country = new RegExp(`^${query.country}$`, 'i');
  if (query.featured === 'true') filter.featured = true;
  if (query.q) {
    const regex = new RegExp(query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { country: regex }, { region: regex }, { description: regex }];
  }
  return filter;
};

export const listDestinations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { published: true, ...listFilter(req.query) };
  const sort = req.query.sort === 'price-asc' ? { fromPricePKR: 1 } : req.query.sort === 'price-desc' ? { fromPricePKR: -1 } : { featured: -1, name: 1 };
  const [items, total] = await Promise.all([
    Destination.find(filter).sort(sort).skip(skip).limit(limit),
    Destination.countDocuments(filter),
  ]);
  sendSuccess(res, items, 'Destinations loaded.', 200, buildMeta({ page, limit, total }));
});

export const getDestination = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = idOrSlug.match(/^[a-f\d]{24}$/i) ? { _id: idOrSlug } : { slug: idOrSlug.toLowerCase() };
  const destination = await Destination.findOne({ ...query, published: true });
  if (!destination) throw new ApiError(404, 'Destination not found.');

  const [resorts, spas, activities, guides, reviews] = await Promise.all([
    Resort.find({ destination: destination._id, published: true }).sort({ featured: -1, pricePerNight: 1 }),
    SpaService.find({ destination: destination._id, isActive: true }).limit(6),
    Activity.find({ destination: destination._id, isActive: true }).limit(6),
    Guide.find({ destination: destination._id, published: true }).limit(4),
    Review.find({ targetType: 'Destination', target: destination._id, isVisible: true })
      .populate('user', 'name avatar')
      .sort({ createdAt: -1 })
      .limit(12),
  ]);

  sendSuccess(
    res,
    { destination, resorts, spas, activities, guides, reviews },
    'Destination loaded.'
  );
});

export const createDestination = asyncHandler(async (req, res) => {
  const slug = await uniqueSlug(Destination, req.body.slug || req.body.name);
  const destination = await Destination.create({ ...req.body, slug });
  sendSuccess(res, destination, 'Destination created.', 201);
});

export const updateDestination = asyncHandler(async (req, res) => {
  const destination = await Destination.findById(req.params.id);
  if (!destination) throw new ApiError(404, 'Destination not found.');
  Object.assign(destination, req.body);
  if (req.body.slug === undefined && req.body.name) {
    destination.slug = await uniqueSlug(Destination, req.body.name, destination._id);
  } else if (req.body.slug) {
    destination.slug = await uniqueSlug(Destination, req.body.slug, destination._id);
  }
  await destination.save();
  sendSuccess(res, destination, 'Destination updated.');
});

export const deleteDestination = asyncHandler(async (req, res) => {
  const destination = await Destination.findById(req.params.id);
  if (!destination) throw new ApiError(404, 'Destination not found.');
  const [resorts, spas, activities, guides] = await Promise.all([
    Resort.countDocuments({ destination: destination._id }),
    SpaService.countDocuments({ destination: destination._id }),
    Activity.countDocuments({ destination: destination._id }),
    Guide.countDocuments({ destination: destination._id }),
  ]);
  if (resorts + spas + activities + guides > 0) {
    throw new ApiError(
      409,
      'This destination still has resorts, experiences or guides attached. Remove or reassign them first.'
    );
  }
  await destination.deleteOne();
  sendSuccess(res, null, 'Destination deleted.');
});

export const listAllDestinationsAdmin = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  const [items, total] = await Promise.all([
    Destination.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Destination.countDocuments(filter),
  ]);
  sendSuccess(res, items, 'Destinations loaded.', 200, buildMeta({ page, limit, total }));
});
