import mongoose from 'mongoose';
import Trip from '../models/Trip.js';
import ItineraryItem from '../models/ItineraryItem.js';
import Booking from '../models/Booking.js';
import Destination from '../models/Destination.js';
import Resort from '../models/Resort.js';
import SpaService from '../models/SpaService.js';
import Activity from '../models/Activity.js';
import DepartureEstimate from '../models/DepartureEstimate.js';
import Notification from '../models/Notification.js';
import Review from '../models/Review.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { buildMeta, parsePagination, sendSuccess } from '../utils/response.js';
import { getBudgetSummary } from '../services/budgetService.js';
import { buildCalendar } from '../services/icsService.js';
import { parseDateOnly, nightsBetween } from '../utils/dates.js';
import { clearUpcomingReminders, notifyBookingStatus } from '../services/notificationService.js';
import { getWeather } from '../services/weatherService.js';

const ownershipFilter = (req) => ({ _id: req.params.id, user: req.user._id });

const getOwnedTrip = async (req) => {
  const trip = await Trip.findOne(ownershipFilter(req)).populate(
    'destination',
    'name slug country region coordinates heroImage'
  );
  if (!trip) throw new ApiError(404, 'Trip not found, or it does not belong to you.');
  return trip;
};

const getOwnedItem = async (req) => {
  const trip = await Trip.findOne({ _id: req.params.tripId, user: req.user._id });
  if (!trip) throw new ApiError(404, 'Trip not found, or it does not belong to you.');
  const item = await ItineraryItem.findOne({ _id: req.params.itemId, trip: trip._id });
  if (!item) throw new ApiError(404, 'Itinerary item not found.');
  return { trip, item };
};

const deriveStatus = (startDate, endDate, requested) => {
  const now = new Date();
  if (requested && ['planning', 'cancelled'].includes(requested)) return requested;
  if (endDate < now) return 'completed';
  if (startDate <= now && endDate >= now) return 'active';
  return 'upcoming';
};

const dateWithinTrip = (date, trip) => {
  const d = new Date(date);
  const start = new Date(trip.startDate);
  const end = new Date(trip.endDate);
  start.setUTCHours(0, 0, 0, 0);
  end.setUTCHours(23, 59, 59, 999);
  return d >= start && d <= end;
};

const normalizeLocation = (location) => {
  if (!location) return { name: '', address: '', coordinates: { lat: null, lng: null } };
  if (typeof location === 'string') return { name: location, address: '', coordinates: { lat: null, lng: null } };
  return {
    name: location.name || '',
    address: location.address || '',
    coordinates: {
      lat: location.coordinates?.lat ?? null,
      lng: location.coordinates?.lng ?? null,
    },
  };
};

export const listTrips = asyncHandler(async (req, res) => {
  const trips = await Trip.find({ user: req.user._id })
    .populate('destination', 'name slug country region heroImage coordinates')
    .sort({ startDate: 1 });
  const enriched = await Promise.all(
    trips.map(async (trip) => {
      const [budget, itemCount] = await Promise.all([
        getBudgetSummary(trip),
        ItineraryItem.countDocuments({ trip: trip._id, status: { $ne: 'cancelled' } }),
      ]);
      return {
        ...trip.toObject(),
        budget,
        itemCount,
        days: nightsBetween(trip.startDate, trip.endDate),
      };
    })
  );
  sendSuccess(res, enriched, 'Trips loaded.');
});

export const createTrip = asyncHandler(async (req, res) => {
  const { title, destination: destinationId, startDate, endDate, totalBudget, accommodation = {} } = req.body;
  const destination = await Destination.findById(destinationId);
  if (!destination || !destination.published) throw new ApiError(404, 'Select a valid destination.');

  const start = parseDateOnly(startDate);
  const end = parseDateOnly(endDate);
  if (!start || !end) throw new ApiError(422, 'Start and end dates are required.');
  if (end < start) throw new ApiError(422, 'The end date must be on or after the start date.');

  const payload = {
    user: req.user._id,
    title,
    destination: destination._id,
    startDate: start,
    endDate: end,
    totalBudget: Number(totalBudget || 0),
    currency: req.body.currency || 'PKR',
    interests: req.body.interests || [],
    dietaryPreferences: req.body.dietaryPreferences || [],
    notes: req.body.notes || '',
    coverImage: req.body.coverImage || destination.heroImage,
    accommodation: {
      name: accommodation.name || '',
      address: accommodation.address || '',
      coordinates: {
        lat: accommodation.coordinates?.lat ?? null,
        lng: accommodation.coordinates?.lng ?? null,
      },
    },
    status: deriveStatus(start, end, req.body.status),
  };

  if (accommodation.resort) {
    const resort = await Resort.findById(accommodation.resort);
    if (resort) {
      payload.accommodation.resort = resort._id;
      payload.accommodation.name = accommodation.name || resort.name;
      payload.accommodation.address = accommodation.address || resort.address;
      payload.accommodation.coordinates = {
        lat: accommodation.coordinates?.lat ?? resort.coordinates.lat,
        lng: accommodation.coordinates?.lng ?? resort.coordinates.lng,
      };
    }
  }

  const trip = await Trip.create(payload);
  const populated = await Trip.findById(trip._id).populate('destination', 'name slug country region coordinates heroImage');
  sendSuccess(res, populated, 'Trip created. Your journal is ready.', 201);
});

export const getTrip = asyncHandler(async (req, res) => {
  const trip = await getOwnedTrip(req);
  const [items, bookings, budget] = await Promise.all([
    ItineraryItem.find({ trip: trip._id }).sort({ date: 1, startTime: 1, sortOrder: 1 }),
    Booking.find({ trip: trip._id }).sort({ date: 1 }),
    getBudgetSummary(trip),
  ]);
  sendSuccess(res, { trip, items, bookings, budget }, 'Trip loaded.');
});

export const updateTrip = asyncHandler(async (req, res) => {
  const trip = await getOwnedTrip(req);
  const allowed = [
    'title',
    'totalBudget',
    'currency',
    'interests',
    'dietaryPreferences',
    'notes',
    'coverImage',
  ];
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) trip[field] = req.body[field];
  });
  if (req.body.destination) {
    const destination = await Destination.findById(req.body.destination);
    if (!destination) throw new ApiError(404, 'Destination not found.');
    trip.destination = destination._id;
    if (!trip.coverImage) trip.coverImage = destination.heroImage;
  }
  if (req.body.startDate) {
    const start = parseDateOnly(req.body.startDate);
    if (!start) throw new ApiError(422, 'Invalid start date.');
    trip.startDate = start;
  }
  if (req.body.endDate) {
    const end = parseDateOnly(req.body.endDate);
    if (!end) throw new ApiError(422, 'Invalid end date.');
    trip.endDate = end;
  }
  if (trip.endDate < trip.startDate) throw new ApiError(422, 'The end date must be on or after the start date.');
  if (req.body.accommodation) {
    const current = trip.accommodation?.toObject ? trip.accommodation.toObject() : trip.accommodation || {};
    trip.accommodation = {
      ...current,
      ...req.body.accommodation,
      coordinates: {
        ...(current.coordinates || {}),
        ...(req.body.accommodation.coordinates || {}),
      },
    };
  }
  if (req.body.status) trip.status = req.body.status;
  else trip.status = deriveStatus(trip.startDate, trip.endDate, trip.status);
  await trip.save();
  const populated = await Trip.findById(trip._id).populate('destination', 'name slug country region coordinates heroImage');
  sendSuccess(res, populated, 'Trip updated.');
});

export const deleteTrip = asyncHandler(async (req, res) => {
  const trip = await getOwnedTrip(req);
  const active = await Booking.find({ trip: trip._id, status: { $in: ['pending', 'confirmed'] } }).select('_id');
  await Booking.updateMany(
    { trip: trip._id, status: { $in: ['pending', 'confirmed'] } },
    { status: 'cancelled', cancelledAt: new Date(), cancellationReason: 'Trip deleted by traveller.' }
  );
  // Keep the bookings as history, but do not leave them pointing at deleted records.
  await Booking.updateMany({ trip: trip._id }, { $unset: { trip: 1, itineraryItem: 1 } });
  // Upcoming reminders must not fire for a deleted trip; past ones stay as history without the link.
  await clearUpcomingReminders({ relatedTrip: trip._id });
  await Notification.updateMany({ relatedTrip: trip._id }, { $unset: { relatedTrip: 1, relatedItineraryItem: 1 } });
  await DepartureEstimate.deleteMany({ trip: trip._id });
  await Review.deleteMany({ targetType: 'Trip', target: trip._id });
  await ItineraryItem.deleteMany({ trip: trip._id });
  await trip.deleteOne();
  const cancelled = await Booking.find({ _id: { $in: active }, status: 'cancelled' });
  for (const booking of cancelled) {
    await notifyBookingStatus(booking, 'cancelled', booking.cancellationReason);
  }
  sendSuccess(res, null, 'Trip deleted.');
});

export const addItineraryItem = asyncHandler(async (req, res) => {
  const trip = await Trip.findOne({ _id: req.params.id, user: req.user._id });
  if (!trip) throw new ApiError(404, 'Trip not found, or it does not belong to you.');

  const payload = {
    trip: trip._id,
    user: req.user._id,
    date: parseDateOnly(req.body.date),
    startTime: req.body.startTime,
    endTime: req.body.endTime || '',
    title: req.body.title,
    type: req.body.type || 'activity',
    location: normalizeLocation(req.body.location),
    estimatedCost: Number(req.body.estimatedCost || 0),
    expenseCategory: req.body.expenseCategory || 'other',
    status: req.body.status || 'planned',
    notes: req.body.notes || '',
    sortOrder: Number(req.body.sortOrder || 0),
  };
  if (!payload.date) throw new ApiError(422, 'A valid activity date is required.');

  if (req.body.serviceType && req.body.serviceId) {
    const Model = req.body.serviceType === 'spa' ? SpaService : req.body.serviceType === 'resort' ? Resort : Activity;
    const service = await Model.findById(req.body.serviceId);
    if (!service) throw new ApiError(404, 'The selected service no longer exists.');
    payload.title = payload.title || service.name;
    payload.estimatedCost = payload.estimatedCost || service.price || service.pricePerNight || 0;
    payload.location = normalizeLocation({
      name: service.location || service.address || service.name,
      address: service.address || '',
      coordinates: service.coordinates,
    });
    payload.type = req.body.serviceType === 'spa' ? 'spa' : req.body.serviceType === 'resort' ? 'resort' : 'activity';
    payload.expenseCategory =
      req.body.serviceType === 'spa' ? 'spa' : req.body.serviceType === 'resort' ? 'accommodation' : 'activity';
    payload.sourceId = service._id;
    payload.sourceModel = req.body.serviceType === 'spa' ? 'SpaService' : req.body.serviceType === 'resort' ? 'Resort' : 'Activity';
  }

  if (!dateWithinTrip(payload.date, trip)) {
    throw new ApiError(422, 'Itinerary items must fall within the trip dates.');
  }
  if (payload.sourceId) {
    const duplicate = await ItineraryItem.findOne({
      trip: trip._id,
      sourceId: payload.sourceId,
      date: payload.date,
      startTime: payload.startTime,
      status: { $ne: 'cancelled' },
    });
    if (duplicate) throw new ApiError(409, 'That experience is already in this trip at the same time.');
  }

  const item = await ItineraryItem.create(payload);
  sendSuccess(res, item, 'Added to your itinerary.', 201);
});

export const updateItineraryItem = asyncHandler(async (req, res) => {
  const { trip, item } = await getOwnedItem(req);
  const fields = ['startTime', 'endTime', 'title', 'type', 'estimatedCost', 'expenseCategory', 'status', 'notes', 'sortOrder'];
  fields.forEach((field) => {
    if (req.body[field] !== undefined) item[field] = req.body[field];
  });
  if (req.body.date) {
    const date = parseDateOnly(req.body.date);
    if (!date || !dateWithinTrip(date, trip)) throw new ApiError(422, 'Itinerary items must fall within the trip dates.');
    item.date = date;
  }
  if (req.body.location) item.location = normalizeLocation(req.body.location);
  const rescheduled = item.isModified('date') || item.isModified('startTime') || item.isModified('status');
  await item.save();
  if (rescheduled) await clearUpcomingReminders({ relatedItineraryItem: item._id });
  sendSuccess(res, item, 'Itinerary item updated.');
});

export const deleteItineraryItem = asyncHandler(async (req, res) => {
  const { item } = await getOwnedItem(req);
  if (item.booking) {
    const booking = await Booking.findById(item.booking);
    if (booking && booking.status !== 'cancelled') {
      throw new ApiError(
        409,
        'This item is linked to a booking. Cancel the booking instead so availability is released correctly.'
      );
    }
  }
  await item.deleteOne();
  await clearUpcomingReminders({ relatedItineraryItem: item._id });
  await Notification.updateMany({ relatedItineraryItem: item._id }, { $unset: { relatedItineraryItem: 1 } });
  await DepartureEstimate.deleteMany({ itineraryItem: item._id });
  sendSuccess(res, null, 'Itinerary item removed.');
});

export const getTripCalendar = asyncHandler(async (req, res) => {
  const trip = await getOwnedTrip(req);
  const items = await ItineraryItem.find({ trip: trip._id, status: { $ne: 'cancelled' } }).sort({
    date: 1,
    startTime: 1,
  });
  const events = items.map((item) => ({
    id: item._id.toString(),
    title: item.title,
    date: item.date,
    startTime: item.startTime,
    endTime: item.endTime,
    location: item.location?.name,
    description: `${trip.title}${item.notes ? ` — ${item.notes}` : ''}`,
    status: item.status,
    durationMinutes: 90,
  }));
  const ics = buildCalendar(events, trip.title);
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="voyager-${trip._id}.ics"`);
  res.send(ics);
});

export const getTripWeather = asyncHandler(async (req, res) => {
  const trip = await getOwnedTrip(req);
  let lat = trip.accommodation?.coordinates?.lat ?? trip.destination?.coordinates?.lat;
  let lng = trip.accommodation?.coordinates?.lng ?? trip.destination?.coordinates?.lng;
  if (lat === null || lng === null || lat === undefined || lng === undefined) {
    throw new ApiError(422, 'Add accommodation coordinates to see trip weather.');
  }
  const weather = await getWeather(lat, lng);
  sendSuccess(res, { weather, location: trip.accommodation?.name || trip.destination?.name }, 'Weather loaded.');
});
