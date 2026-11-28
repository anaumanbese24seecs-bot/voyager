import Notification from '../models/Notification.js';
import Booking from '../models/Booking.js';
import ItineraryItem from '../models/ItineraryItem.js';
import Trip from '../models/Trip.js';
import { env } from '../config/env.js';
import { getForecastForDate } from './weatherService.js';
import { getRouteDurationMinutes } from './placesService.js';
import { formatDate } from '../utils/dates.js';

const HOUR = 3600000;

const buildChannels = (user, type) => {
  const prefs = user.travelPreferences?.alertChannels || {};
  const notificationPrefs = user.notificationPreferences || {};
  const whatsappWanted =
    (prefs.whatsapp || false) && notificationPrefs.bookingReminders !== false;
  const channels = [
    {
      channel: 'inApp',
      status: 'sent',
      sentAt: new Date(),
      detail: 'Delivered to the in-app notification centre.',
    },
    {
      channel: 'calendar',
      status: 'pending',
      detail: 'Download the Voyager .ics calendar file to add this reminder to any calendar app.',
    },
  ];

  if (prefs.email || notificationPrefs.email) {
    channels.push({
      channel: 'email',
      status: 'skipped',
      detail: 'Email delivery is not configured in this deployment. In-app delivery is the working fallback.',
    });
  }

  if (whatsappWanted) {
    channels.push({
      channel: 'whatsapp',
      status: env.whatsapp.enabled ? 'pending' : 'skipped',
      detail: env.whatsapp.enabled
        ? 'WhatsApp Business API is configured; the approved template message is queued for this reminder.'
        : 'WhatsApp Business API credentials are not configured. In-app notifications remain available; see the README for the integration path.',
    });
  }

  return channels;
};

const createIfNew = async (user, payload) => {
  const channels = buildChannels(user, payload.type);
  try {
    await Notification.updateOne(
      { dedupeKey: payload.dedupeKey },
      {
        $setOnInsert: {
          ...payload,
          user: user._id,
          channels,
        },
      },
      { upsert: true }
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
  }
};

const clampScheduled = (date) => {
  const now = Date.now();
  return new Date(Math.max(date.getTime(), now));
};

const combineDateTime = (date, time = '09:00') => {
  const d = new Date(date);
  const [h, m] = (time || '09:00').split(':').map(Number);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), h, m, 0));
};

const departureAdvice = async (item, trip) => {
  const from = trip.accommodation?.coordinates;
  const to = item.location?.coordinates;
  if (!from?.lat || !to?.lat) return null;
  const [routeMinutes, forecast] = await Promise.all([
    getRouteDurationMinutes(from, to),
    getForecastForDate(from.lat, from.lng, item.date),
  ]);
  if (!routeMinutes) return null;
  const probability = forecast.day?.precipitationProbability ?? 0;
  const buffer = probability >= 60 ? 20 : probability >= 30 ? 10 : 5;
  const start = combineDateTime(item.date, item.startTime);
  const leaveAt = new Date(start.getTime() - (routeMinutes + buffer) * 60000);
  return {
    routeMinutes,
    buffer,
    probability,
    forecast: forecast.day?.description || 'forecast unavailable',
    leaveAt,
  };
};

export const syncUserNotifications = async (user) => {
  const prefs = user.notificationPreferences || {};
  const now = new Date();
  const horizon = new Date(now.getTime() + 30 * 86400000);

  if (prefs.bookingReminders !== false) {
    const bookings = await Booking.find({
      user: user._id,
      status: { $in: ['pending', 'confirmed'] },
      date: { $gte: new Date(now.getTime() - 86400000), $lte: horizon },
    }).populate('trip', 'title accommodation');
    for (const booking of bookings) {
      const start = combineDateTime(booking.date, booking.startTime || '09:00');
      const reminders = [
        { key: '24h', when: new Date(start.getTime() - 24 * HOUR), label: 'tomorrow' },
        { key: '2h', when: new Date(start.getTime() - 2 * HOUR), label: 'in a couple of hours' },
      ];
      for (const reminder of reminders) {
        await createIfNew(user, {
          type: 'booking_reminder',
          title: `Upcoming booking: ${booking.serviceName}`,
          body: `${booking.serviceName} is scheduled for ${formatDate(booking.date)} at ${
            booking.startTime || '09:00'
          } (${booking.status}). This reminder is set for ${reminder.label}. Reference: ${
            booking.referenceNumber || 'not provided'
          }.`,
          relatedBooking: booking._id,
          relatedTrip: booking.trip?._id,
          scheduledFor: clampScheduled(reminder.when),
          dedupeKey: `booking:${booking._id}:${reminder.key}`,
          meta: { bookingStatus: booking.status, provider: booking.provider },
        });
      }
    }
  }

  const trips = await Trip.find({
    user: user._id,
    status: { $nin: ['cancelled', 'completed'] },
    endDate: { $gte: now },
    startDate: { $lte: horizon },
  });
  const tripIds = trips.map((trip) => trip._id);
  const tripById = new Map(trips.map((trip) => [String(trip._id), trip]));
  const items = await ItineraryItem.find({
    trip: { $in: tripIds },
    date: { $gte: new Date(now.getTime() - 86400000), $lte: horizon },
    status: { $ne: 'cancelled' },
  }).sort({ date: 1, startTime: 1 });

  for (const item of items) {
    const trip = tripById.get(String(item.trip));
    if (!trip) continue;
    const start = combineDateTime(item.date, item.startTime);
    if (prefs.itineraryReminders !== false) {
      await createIfNew(user, {
        type: 'itinerary_reminder',
        title: `Itinerary reminder: ${item.title}`,
        body: `${item.title} is planned for ${formatDate(item.date)} at ${item.startTime} in ${
          item.location?.name || trip.title
        }. Estimated cost: PKR ${(item.estimatedCost || 0).toLocaleString()}.`,
        relatedTrip: trip._id,
        relatedItineraryItem: item._id,
        scheduledFor: clampScheduled(new Date(start.getTime() - 3 * HOUR)),
        dedupeKey: `itinerary:${item._id}:3h`,
        meta: { tripTitle: trip.title },
      });
    }

    if (prefs.departureReminders !== false && ['transport', 'external', 'activity', 'spa'].includes(item.type)) {
      const advice = await departureAdvice(item, trip);
      if (advice) {
        await createIfNew(user, {
          type: 'departure_reminder',
          title: `Departure advice: ${item.title}`,
          body: `Plan to leave ${trip.accommodation?.name || 'your accommodation'} around ${advice.leaveAt
            .toISOString()
            .slice(11, 16)} UTC. Route time is about ${advice.routeMinutes} minutes with a ${advice.buffer}-minute buffer. Forecast: ${advice.forecast} (${advice.probability}% precipitation probability). This is an estimate, not live traffic.`,
          relatedTrip: trip._id,
          relatedItineraryItem: item._id,
          scheduledFor: clampScheduled(new Date(start.getTime() - 4 * HOUR)),
          dedupeKey: `departure:${item._id}:${advice.buffer}`,
          meta: {
            routeMinutes: advice.routeMinutes,
            buffer: advice.buffer,
            precipitationProbability: advice.probability,
          },
        });
      }
    }
  }

  return true;
};

export const notifyBookingStatus = async (booking, status, note = '') => {
  const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);
  await createIfNew(
    { _id: booking.user, travelPreferences: { alertChannels: { inApp: true } }, notificationPreferences: {} },
    {
      type: 'booking_update',
      title: `Booking ${statusLabel.toLowerCase()}: ${booking.serviceName}`,
      body: `Your booking for ${booking.serviceName} on ${formatDate(booking.date)}${
        booking.startTime ? ` at ${booking.startTime}` : ''
      } is now ${statusLabel.toLowerCase()}.${note ? ` ${note}` : ''}`,
      relatedBooking: booking._id,
      relatedTrip: booking.trip,
      scheduledFor: new Date(),
      dedupeKey: `booking-status:${booking._id}:${status}:${Date.now()}`,
      meta: { status },
    }
  );
};
