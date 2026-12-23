import Booking from '../models/Booking.js';
import Trip from '../models/Trip.js';
import SpaService from '../models/SpaService.js';
import Activity from '../models/Activity.js';
import Resort from '../models/Resort.js';
import ItineraryItem from '../models/ItineraryItem.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { buildMeta, parsePagination, sendSuccess } from '../utils/response.js';
import { assertSlotAvailable, getResortAvailability } from '../services/availabilityService.js';
import { notifyBookingStatus } from '../services/notificationService.js';
import { withLock } from '../utils/keyedLock.js';
import { nightsBetween, parseDateOnly, addMinutesToTime } from '../utils/dates.js';

const makeReference = (prefix = 'VYG') =>
  `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

const EXPENSE_BY_TYPE = {
  spa: 'spa',
  activity: 'activity',
  resort: 'accommodation',
  external: 'other',
};

const ITEM_TYPE_BY_TYPE = {
  spa: 'spa',
  activity: 'activity',
  resort: 'resort',
  external: 'external',
};

const getOwnedTrip = async (tripId, userId) => {
  if (!tripId) return null;
  const trip = await Trip.findOne({ _id: tripId, user: userId });
  if (!trip) throw new ApiError(404, 'Trip not found, or it does not belong to you.');
  return trip;
};

const attachItineraryItem = async (booking, { trip, location, durationMinutes, notes }) => {
  if (!trip) return null;

  // Idempotent: if this booking is already represented on the itinerary, update
  // that item rather than creating a duplicate entry.
  const existing =
    (booking.itineraryItem && (await ItineraryItem.findById(booking.itineraryItem))) ||
    (await ItineraryItem.findOne({ booking: booking._id }));

  const payload = {
    trip: trip._id,
    user: booking.user,
    date: booking.date,
    startTime: booking.startTime || '09:00',
    endTime:
      booking.endTime ||
      (booking.startTime ? addMinutesToTime(booking.startTime, durationMinutes || 90) : ''),
    title: booking.serviceName,
    type: ITEM_TYPE_BY_TYPE[booking.type] || 'activity',
    location: location || { name: '', address: '', coordinates: { lat: null, lng: null } },
    estimatedCost: booking.totalCost,
    expenseCategory: EXPENSE_BY_TYPE[booking.type] || 'other',
    booking: booking._id,
    status: booking.status === 'confirmed' ? 'confirmed' : booking.status === 'cancelled' ? 'cancelled' : 'pending',
    notes: notes || '',
    sourceModel: booking.serviceModel || 'Booking',
    sourceId: booking.service || booking._id,
    isExternal: booking.type === 'external',
  };

  const item = existing
    ? await ItineraryItem.findByIdAndUpdate(existing._id, payload, { returnDocument: 'after' })
    : await ItineraryItem.create(payload);

  if (!booking.itineraryItem || String(booking.itineraryItem) !== String(item._id)) {
    booking.itineraryItem = item._id;
    await booking.save();
  }
  return item;
};

const submitBooking = async (req, res) => {
  const { type, tripId, guests = 1, notes = '', provider = 'Voyager' } = req.body;
  const trip = await getOwnedTrip(tripId, req.user._id);
  const date = parseDateOnly(req.body.date);
  if (!date) throw new ApiError(422, 'A valid booking date is required.');

  let bookingPayload;
  let itineraryExtras;

  if (type === 'spa' || type === 'activity') {
    const Model = type === 'spa' ? SpaService : Activity;
    const serviceModel = type === 'spa' ? 'SpaService' : 'Activity';
    const service = await Model.findById(req.body.serviceId);
    if (!service || !service.isActive) throw new ApiError(404, 'That experience is no longer available.');
    if (!req.body.startTime) throw new ApiError(422, 'Select an available time slot.');
    await assertSlotAvailable({
      serviceModel,
      service,
      date,
      startTime: req.body.startTime,
      capacity: service.capacityPerSlot,
    });
    const totalCost = Number(service.price) * Math.max(1, Number(guests));
    const extraDays = Math.floor(service.durationMinutes / 1440);
    bookingPayload = {
      user: req.user._id,
      trip: trip?._id,
      type,
      provider: 'Voyager',
      serviceModel,
      service: service._id,
      serviceName: service.name,
      destination: service.destination,
      date,
      // Multi-day tours finish on a later date.
      endDate: extraDays ? new Date(date.getTime() + extraDays * 86400000) : undefined,
      startTime: req.body.startTime,
      endTime: addMinutesToTime(req.body.startTime, service.durationMinutes),
      guests: Math.max(1, Number(guests)),
      totalCost,
      currency: service.currency || 'PKR',
      status: 'pending',
      referenceNumber: makeReference('VYG'),
      notes,
    };
    itineraryExtras = {
      trip,
      location: {
        name: service.location,
        address: service.location,
        coordinates: service.coordinates || { lat: null, lng: null },
      },
      durationMinutes: service.durationMinutes,
      notes: `Booking reference ${bookingPayload.referenceNumber}. Awaiting confirmation.`,
    };
  } else if (type === 'resort') {
    const resort = await Resort.findById(req.body.serviceId);
    if (!resort || !resort.published) throw new ApiError(404, 'That resort is no longer available.');
    const checkOut = parseDateOnly(req.body.endDate || req.body.checkOut);
    if (!checkOut) throw new ApiError(422, 'A valid check-out date is required.');
    const availability = await getResortAvailability(resort, req.body.date, req.body.endDate || req.body.checkOut);
    if (!availability.available) throw new ApiError(409, 'No rooms are available for those dates.');
    const rooms = Math.max(1, Number(req.body.rooms || 1));
    if (rooms > availability.roomsLeft) throw new ApiError(409, 'Not enough rooms remain for those dates.');
    const nights = nightsBetween(date, checkOut);
    bookingPayload = {
      user: req.user._id,
      trip: trip?._id,
      type: 'resort',
      provider: resort.name,
      serviceModel: 'Resort',
      service: resort._id,
      serviceName: resort.name,
      destination: resort.destination,
      date,
      endDate: checkOut,
      startTime: resort.checkInTime || '14:00',
      endTime: resort.checkOutTime || '11:00',
      guests: Math.max(1, Number(guests)),
      rooms,
      totalCost: Number(resort.pricePerNight) * nights * rooms,
      currency: resort.currency || 'PKR',
      status: 'pending',
      referenceNumber: makeReference('VYG'),
      notes: `${rooms} room${rooms > 1 ? 's' : ''}, ${nights} night${nights > 1 ? 's' : ''}. ${notes}`.trim(),
    };
    itineraryExtras = {
      trip,
      location: {
        name: resort.name,
        address: resort.address,
        coordinates: resort.coordinates,
      },
      durationMinutes: 120,
      notes: `Stay from ${req.body.date} to ${req.body.endDate || req.body.checkOut}.`,
    };
  } else if (type === 'external') {
    if (!req.body.serviceName) throw new ApiError(422, 'Enter the booking or service name.');
    const allowedProviders = ['Skyscanner', 'Bookkaro', 'TicketWala', 'Other'];
    const normalizedProvider = allowedProviders.includes(provider) ? provider : 'Other';
    bookingPayload = {
      user: req.user._id,
      trip: trip?._id,
      type: 'external',
      provider: normalizedProvider,
      serviceModel: '',
      serviceName: req.body.serviceName,
      destination: req.body.destination || trip?.destination || null,
      date,
      endDate: req.body.endDate ? parseDateOnly(req.body.endDate) : undefined,
      startTime: req.body.startTime || '09:00',
      endTime: req.body.endTime || '',
      guests: Math.max(1, Number(guests)),
      totalCost: Number(req.body.totalCost || 0),
      currency: req.body.currency || 'PKR',
      status: req.body.status === 'pending' ? 'pending' : 'confirmed',
      referenceNumber: req.body.referenceNumber || '',
      externalUrl: req.body.externalUrl || '',
      notes: `Manually recorded external booking. Voyager does not synchronise with ${normalizedProvider}. ${
        notes || ''
      }`.trim(),
    };
    itineraryExtras = {
      trip,
      location: {
        name: req.body.location?.name || req.body.serviceName,
        address: req.body.location?.address || '',
        coordinates: req.body.location?.coordinates || { lat: null, lng: null },
      },
      durationMinutes: 120,
      notes: bookingPayload.notes,
    };
  } else {
    throw new ApiError(422, 'Choose a valid booking type.');
  }

  const booking = await Booking.create(bookingPayload);
  const item = await attachItineraryItem(booking, itineraryExtras || {});
  await notifyBookingStatus(
    booking,
    booking.status,
    booking.type === 'external'
      ? 'Recorded manually from an external provider. No automatic synchronisation takes place.'
      : 'Your booking request has been saved. The resort team will confirm it.'
  );
  const populated = await Booking.findById(booking._id).populate('trip', 'title startDate endDate');
  sendSuccess(
    res,
    { booking: populated, itineraryItem: item },
    booking.type === 'external' ? 'External booking recorded.' : 'Booking request submitted.',
    201
  );
};

export const createBooking = asyncHandler((req, res) =>
  req.body.serviceId
    ? withLock(String(req.body.serviceId), () => submitBooking(req, res))
    : submitBooking(req, res)
);

export const listBookings = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = { user: req.user._id };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.type) filter.type = req.query.type;
  if (req.query.trip) filter.trip = req.query.trip;
  if (req.query.upcoming === 'true') {
    filter.date = { $gte: new Date(new Date().setUTCHours(0, 0, 0, 0)) };
    filter.status = { $in: ['pending', 'confirmed'] };
  }
  const [items, total] = await Promise.all([
    Booking.find(filter)
      .populate('trip', 'title startDate endDate')
      .populate('destination', 'name slug country')
      .sort({ date: 1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);
  sendSuccess(res, items, 'Bookings loaded.', 200, buildMeta({ page, limit, total }));
});

export const getBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id })
    .populate('trip', 'title startDate endDate')
    .populate('destination', 'name slug country')
    .populate('service');
  if (!booking) throw new ApiError(404, 'Booking not found, or it does not belong to you.');
  sendSuccess(res, booking, 'Booking loaded.');
});

export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id });
  if (!booking) throw new ApiError(404, 'Booking not found, or it does not belong to you.');
  if (['cancelled', 'completed'].includes(booking.status)) {
    throw new ApiError(409, `This booking is already ${booking.status}.`);
  }
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  if (new Date(booking.date) < today) {
    throw new ApiError(409, 'Past bookings cannot be cancelled online. Please contact the resort.');
  }
  booking.status = 'cancelled';
  booking.cancelledAt = new Date();
  booking.cancellationReason = req.body.reason || 'Cancelled by traveller.';
  await booking.save();
  if (booking.itineraryItem) {
    await ItineraryItem.findByIdAndUpdate(booking.itineraryItem, { status: 'cancelled' });
  }
  await notifyBookingStatus(booking, 'cancelled', booking.cancellationReason);
  sendSuccess(res, booking, 'Booking cancelled.');
});

export const updateBookingStatus = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, 'Booking not found.');
  const { status, note = '' } = req.body;
  if (!['pending', 'confirmed', 'cancelled', 'completed'].includes(status)) {
    throw new ApiError(422, 'Invalid booking status.');
  }
  const changed = booking.status !== status;
  booking.status = status;
  if (status === 'cancelled') {
    booking.cancelledAt = new Date();
    booking.cancellationReason = note || 'Cancelled by Voyager.';
  }
  await booking.save();
  if (booking.itineraryItem) {
    const mapped = status === 'cancelled' ? 'cancelled' : status;
    await ItineraryItem.findByIdAndUpdate(booking.itineraryItem, { status: mapped });
  }
  if (changed) await notifyBookingStatus(booking, status, note);
  sendSuccess(res, booking, `Booking marked ${status}.`);
});

export const listAllBookingsAdmin = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.type) filter.type = req.query.type;
  if (req.query.q) {
    const regex = new RegExp(req.query.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ serviceName: regex }, { referenceNumber: regex }, { provider: regex }];
  }
  const [items, total] = await Promise.all([
    Booking.find(filter)
      .populate('user', 'name email')
      .populate('trip', 'title startDate endDate')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Booking.countDocuments(filter),
  ]);
  sendSuccess(res, items, 'Bookings loaded.', 200, buildMeta({ page, limit, total }));
});

export const externalProviders = asyncHandler(async (req, res) => {
  sendSuccess(
    res,
    [
      { name: 'Skyscanner', url: 'https://www.skyscanner.net/', description: 'Flights and travel search' },
      { name: 'Bookkaro', url: 'https://bookkaro.com.pk/', description: 'Local stays, buses and tickets' },
      { name: 'TicketWala', url: 'https://ticketwala.pk/', description: 'Local event and travel tickets' },
    ],
    'External booking partners loaded.'
  );
});
