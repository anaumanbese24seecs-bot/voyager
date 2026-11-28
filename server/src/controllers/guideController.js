import Guide from '../models/Guide.js';
import Destination from '../models/Destination.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { buildMeta, parsePagination, sendSuccess } from '../utils/response.js';
import { uniqueSlug } from '../utils/slugify.js';

export const listGuides = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { published: true };
  if (req.query.destination) {
    const destination = req.query.destination.match(/^[a-f\d]{24}$/i)
      ? await Destination.findById(req.query.destination)
      : await Destination.findOne({ slug: req.query.destination.toLowerCase() });
    if (destination) filter.destination = destination._id;
  }
  if (req.query.tag) filter.tags = req.query.tag;
  if (req.query.q) {
    const regex = new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { excerpt: regex }, { content: regex }, { tags: regex }];
  }
  const [items, total] = await Promise.all([
    Guide.find(filter)
      .populate('destination', 'name slug country')
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('-content'),
    Guide.countDocuments(filter),
  ]);
  sendSuccess(res, items, 'Travel guides loaded.', 200, buildMeta({ page, limit, total }));
});

export const getGuide = asyncHandler(async (req, res) => {
  const query = req.params.idOrSlug.match(/^[a-f\d]{24}$/i)
    ? { _id: req.params.idOrSlug }
    : { slug: req.params.idOrSlug.toLowerCase() };
  const guide = await Guide.findOne({ ...query, published: true }).populate(
    'destination',
    'name slug country heroImage'
  );
  if (!guide) throw new ApiError(404, 'Travel guide not found.');
  const more = await Guide.find({ _id: { $ne: guide._id }, published: true })
    .sort({ publishedAt: -1 })
    .limit(3)
    .select('-content');
  sendSuccess(res, { guide, more }, 'Travel guide loaded.');
});

export const createGuide = asyncHandler(async (req, res) => {
  const slug = await uniqueSlug(Guide, req.body.slug || req.body.title);
  const guide = await Guide.create({ ...req.body, slug });
  sendSuccess(res, guide, 'Travel guide created.', 201);
});

export const updateGuide = asyncHandler(async (req, res) => {
  const guide = await Guide.findById(req.params.id);
  if (!guide) throw new ApiError(404, 'Travel guide not found.');
  Object.assign(guide, req.body);
  if (req.body.slug === undefined && req.body.title) guide.slug = await uniqueSlug(Guide, req.body.title, guide._id);
  else if (req.body.slug) guide.slug = await uniqueSlug(Guide, req.body.slug, guide._id);
  await guide.save();
  sendSuccess(res, guide, 'Travel guide updated.');
});

export const deleteGuide = asyncHandler(async (req, res) => {
  const guide = await Guide.findById(req.params.id);
  if (!guide) throw new ApiError(404, 'Travel guide not found.');
  await guide.deleteOne();
  sendSuccess(res, null, 'Travel guide deleted.');
});

export const listGuidesAdmin = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const [items, total] = await Promise.all([
    Guide.find().populate('destination', 'name slug').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Guide.countDocuments(),
  ]);
  sendSuccess(res, items, 'Travel guides loaded.', 200, buildMeta({ page, limit, total }));
});
