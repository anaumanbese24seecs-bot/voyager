import Notification from '../models/Notification.js';
import Booking from '../models/Booking.js';
import ItineraryItem from '../models/ItineraryItem.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { buildMeta, parsePagination, sendSuccess } from '../utils/response.js';
import { syncUserNotifications } from '../services/notificationService.js';
import { buildCalendar } from '../services/icsService.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination({ ...req.query, limit: req.query.limit || 30 });
  const filter = { user: req.user._id };
  if (req.query.unread === 'true') filter.readAt = null;
  if (req.query.type) filter.type = req.query.type;
  const [items, total, unread] = await Promise.all([
    Notification.find(filter).sort({ scheduledFor: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: req.user._id, readAt: null }),
  ]);
  sendSuccess(res, items, 'Notifications loaded.', 200, { ...buildMeta({ page, limit, total }), unread });
});

export const syncNotifications = asyncHandler(async (req, res) => {
  await syncUserNotifications(req.user);
  const [items, unread] = await Promise.all([
    Notification.find({ user: req.user._id }).sort({ scheduledFor: -1 }).limit(40),
    Notification.countDocuments({ user: req.user._id, readAt: null }),
  ]);
  sendSuccess(res, items, 'Reminders synchronised.', 200, { unread });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({ _id: req.params.id, user: req.user._id });
  if (!notification) throw new ApiError(404, 'Notification not found.');
  notification.readAt = new Date();
  await notification.save();
  sendSuccess(res, notification, 'Notification marked as read.');
});

export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, readAt: null }, { readAt: new Date() });
  sendSuccess(res, null, 'All notifications marked as read.');
});

export const dismissNotification = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({ _id: req.params.id, user: req.user._id });
  if (!notification) throw new ApiError(404, 'Notification not found.');
  notification.dismissedAt = new Date();
  notification.readAt = notification.readAt || new Date();
  await notification.save();
  sendSuccess(res, null, 'Notification dismissed.');
});

export const unreadCount = asyncHandler(async (req, res) => {
  const unread = await Notification.countDocuments({ user: req.user._id, readAt: null });
  sendSuccess(res, { unread }, 'Unread count loaded.');
});

export const downloadCalendar = asyncHandler(async (req, res) => {
  const [bookings, items] = await Promise.all([
    Booking.find({
      user: req.user._id,
      status: { $in: ['pending', 'confirmed'] },
      date: { $gte: new Date(Date.now() - 86400000) },
    }).populate('trip', 'title'),
    ItineraryItem.find({
      user: req.user._id,
      status: { $ne: 'cancelled' },
      date: { $gte: new Date(Date.now() - 86400000) },
    }).populate('trip', 'title'),
  ]);

  const bookingEvents = bookings.map((booking) => ({
    id: `booking-${booking._id}`,
    title: `Voyager booking: ${booking.serviceName}`,
    date: booking.date,
    startTime: booking.startTime || '09:00',
    endTime: booking.endTime,
    location: booking.provider,
    description: `Reference: ${booking.referenceNumber || 'n/a'}. Status: ${booking.status}. Trips: ${booking.trip?.title || '—'}`,
    status: booking.status,
    durationMinutes: 90,
  }));

  const itemEvents = items.map((item) => ({
    id: `item-${item._id}`,
    title: item.title,
    date: item.date,
    startTime: item.startTime,
    endTime: item.endTime,
    location: item.location?.name,
    description: `${item.trip?.title || 'Voyager trip'}${item.notes ? ` — ${item.notes}` : ''}`,
    status: item.status,
    durationMinutes: 90,
  }));

  const ics = buildCalendar([...bookingEvents, ...itemEvents], 'Voyager Reminders');
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="voyager-reminders.ics"');
  res.send(ics);
});
