import User from '../models/User.js';
import Booking from '../models/Booking.js';
import Trip from '../models/Trip.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { buildMeta, parsePagination, sendSuccess } from '../utils/response.js';

export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.q) {
    const regex = new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  const enriched = await Promise.all(
    items.map(async (user) => {
      const [tripCount, bookingCount] = await Promise.all([
        Trip.countDocuments({ user: user._id }),
        Booking.countDocuments({ user: user._id }),
      ]);
      return { ...user.toSafeJSON(), tripCount, bookingCount };
    })
  );
  sendSuccess(res, enriched, 'Users loaded.', 200, buildMeta({ page, limit, total }));
});

export const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.');
  if (String(user._id) === String(req.user._id) && req.body.role && req.body.role !== 'admin') {
    throw new ApiError(400, 'You cannot remove your own administrator role.');
  }
  if (req.body.role && !['user', 'admin'].includes(req.body.role)) {
    throw new ApiError(422, 'Invalid role.');
  }
  ['name', 'phone', 'whatsappNumber', 'role', 'isActive'].forEach((field) => {
    if (req.body[field] !== undefined) user[field] = req.body[field];
  });
  await user.save();
  sendSuccess(res, user.toSafeJSON(), 'User updated.');
});

export const getUserDetail = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.');
  const [trips, bookings] = await Promise.all([
    Trip.find({ user: user._id }).populate('destination', 'name').sort({ startDate: -1 }),
    Booking.find({ user: user._id }).sort({ date: -1 }).limit(20),
  ]);
  sendSuccess(res, { user: user.toSafeJSON(), trips, bookings }, 'User loaded.');
});

export const deactivateUser = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) {
    throw new ApiError(400, 'You cannot deactivate your own account.');
  }
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.');
  user.isActive = false;
  await user.save();
  sendSuccess(res, user.toSafeJSON(), 'User deactivated.');
});
