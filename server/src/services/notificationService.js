import Notification from '../models/Notification.js';
import Booking from '../models/Booking.js';
import ItineraryItem from '../models/ItineraryItem.js';
import Trip from '../models/Trip.js';
import DepartureEstimate from '../models/DepartureEstimate.js';
import { env } from '../config/env.js';
import { getForecastForDate } from './weatherService.js';
import { getTrafficAwareRoute } from './trafficService.js';
import User from '../models/User.js';
import { emailConfigured } from '../config/env.js';
import { queueEmail } from './emailService.js';
import { formatDate, localTimeLabel, toInstant } from '../utils/dates.js';

const HOUR = 3600000;
const DEPARTURE_CHANGE_THRESHOLD_MINUTES = 5;

const pushConfigured = () => Boolean(env.vapid.publicKey && env.vapid.privateKey);

// Keeps email to the reminders that matter; every reminder still appears in the app.
const EMAILED_TYPES = ['booking_reminder', 'itinerary_reminder', 'departure_change'];

const buildChannels = (user, { type, emailable = true }) => {
  const prefs = user.travelPreferences?.alertChannels || {};
  const notificationPrefs = user.notificationPreferences || {};
  const channels = [
    {
      channel: 'inApp',
      status: 'sent',
      sentAt: new Date(),
      attempts: 1,
      lastAttemptAt: new Date(),
      detail: 'Delivered to the in-app notification centre.',
    },
    {
      channel: 'calendar',
      status: 'ready',
      detail: 'Available immediately as an .ics calendar download from the notification centre or trip page.',
    },
  ];

  if ((prefs.email || notificationPrefs.email) && emailable && EMAILED_TYPES.includes(type)) {
    channels.push({
      channel: 'email',
      status: emailConfigured() ? 'pending' : 'skipped',
      detail: emailConfigured()
        ? 'Queued; it will be emailed at the scheduled time.'
        : 'Email sending is not configured. In-app delivery and the .ics download still work.',
    });
  }

  if (prefs.browserPush) {
    channels.push({
      channel: 'browserPush',
      status: pushConfigured() ? 'pending' : 'skipped',
      detail: pushConfigured()
        ? 'Queued for the browser push service; the scheduler will deliver it at the scheduled time.'
        : 'Browser push is not configured (VAPID keys are missing). In-app delivery remains available.',
    });
  }

  const whatsappWanted = (prefs.whatsapp || false) && notificationPrefs.bookingReminders !== false;
  if (whatsappWanted) {
    channels.push({
      channel: 'whatsapp',
      status: env.whatsapp.enabled ? 'pending' : 'skipped',
      detail: env.whatsapp.enabled
        ? 'WhatsApp Business API is configured; the approved template will be sent by the reminder scheduler.'
        : 'WhatsApp Business API credentials are not configured. In-app notifications remain available; see the README for the integration path.',
    });
  }

  return channels;
};

const createIfNew = async (user, { emailable, ...payload }) => {
  const channels = buildChannels(user, { type: payload.type, emailable });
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

const clampScheduled = (date) => new Date(Math.max(date.getTime(), Date.now()));

const describeRoute = (route) => {
  if (!route) return 'Route time unavailable.';
  if (route.liveTraffic) {
    return `Live traffic adds about ${route.trafficDelayMinutes} minutes to a ${route.routeMinutes}-minute drive (TomTom).`;
  }
  return `Route estimate is about ${route.routeMinutes} minutes (OSRM; live traffic is not configured).`;
};

const departureAdvice = async (item, trip) => {
  const from = trip.accommodation?.coordinates;
  const to = item.location?.coordinates;
  if (!from?.lat || !to?.lat) return null;

  const [route, forecast] = await Promise.all([
    getTrafficAwareRoute(from, to),
    getForecastForDate(from.lat, from.lng, item.date),
  ]);
  if (!route) return null;

  const probability = forecast.day?.precipitationProbability ?? 0;
  const buffer = probability >= 60 ? 20 : probability >= 30 ? 10 : 5;
  const start = toInstant(item.date, item.startTime);
  const leaveAt = new Date(start.getTime() - (route.routeMinutes + buffer) * 60000);

  return {
    routeMinutes: route.routeMinutes,
    trafficDelayMinutes: route.trafficDelayMinutes,
    liveTraffic: route.liveTraffic,
    source: route.source,
    routeNotice: route.notice,
    buffer,
    probability,
    forecast: forecast.day?.description || 'forecast unavailable',
    leaveAt,
  };
};

const recordDepartureChange = async (user, item, trip, advice) => {
  const existing = await DepartureEstimate.findOne({ user: user._id, itineraryItem: item._id });
  const leaveLabel = localTimeLabel(advice.leaveAt);

  if (!existing) {
    await DepartureEstimate.create({
      user: user._id,
      trip: trip._id,
      itineraryItem: item._id,
      leaveAt: advice.leaveAt,
      routeMinutes: advice.routeMinutes,
      trafficDelayMinutes: advice.trafficDelayMinutes,
      bufferMinutes: advice.buffer,
      source: advice.source,
      liveTraffic: advice.liveTraffic,
      weatherProbability: advice.probability,
      weatherDescription: advice.forecast,
      lastCheckedAt: new Date(),
    });
    return { changed: false, firstEstimate: true };
  }

  const differenceMinutes = Math.round((advice.leaveAt.getTime() - existing.leaveAt.getTime()) / 60000);
  const previousLeaveAt = existing.leaveAt;

  existing.previousLeaveAt = previousLeaveAt;
  existing.leaveAt = advice.leaveAt;
  existing.routeMinutes = advice.routeMinutes;
  existing.trafficDelayMinutes = advice.trafficDelayMinutes;
  existing.bufferMinutes = advice.buffer;
  existing.source = advice.source;
  existing.liveTraffic = advice.liveTraffic;
  existing.weatherProbability = advice.probability;
  existing.weatherDescription = advice.forecast;
  existing.lastCheckedAt = new Date();
  await existing.save();

  if (Math.abs(differenceMinutes) < DEPARTURE_CHANGE_THRESHOLD_MINUTES) {
    return { changed: false, differenceMinutes, previousLeaveAt };
  }

  const direction = differenceMinutes > 0 ? 'later' : 'earlier';
  await createIfNew(user, {
    type: 'departure_change',
    title: `Departure time changed for ${item.title}`,
    body: `Your advised departure moved ${Math.abs(differenceMinutes)} minutes ${direction}: from ${localTimeLabel(
      previousLeaveAt
    )} to ${leaveLabel}. ${describeRoute(advice)} Forecast: ${advice.forecast} (${advice.probability}% precipitation probability).`,
    relatedTrip: trip._id,
    relatedItineraryItem: item._id,
    scheduledFor: new Date(),
    dedupeKey: `departure-change:${item._id}:${advice.leaveAt.toISOString()}`,
    meta: {
      previousLeaveAt,
      leaveAt: advice.leaveAt,
      differenceMinutes,
      source: advice.source,
      liveTraffic: advice.liveTraffic,
      trafficDelayMinutes: advice.trafficDelayMinutes,
      routeMinutes: advice.routeMinutes,
      precipitationProbability: advice.probability,
    },
  });

  return { changed: true, differenceMinutes, previousLeaveAt };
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
      const start = toInstant(booking.date, booking.startTime || '09:00');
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
    const start = toInstant(item.date, item.startTime);
    if (prefs.itineraryReminders !== false) {
      await createIfNew(user, {
        type: 'itinerary_reminder',
        // A booked item already gets a booking reminder email.
        emailable: !item.booking,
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

    if (
      prefs.departureReminders !== false &&
      ['transport', 'external', 'activity', 'spa'].includes(item.type) &&
      start.getTime() - now.getTime() <= 7 * 86400000
    ) {
      const advice = await departureAdvice(item, trip);
      if (advice) {
        const change = await recordDepartureChange(user, item, trip, advice);
        await createIfNew(user, {
          type: 'departure_reminder',
          title: `Departure advice: ${item.title}`,
          body: `Plan to leave ${trip.accommodation?.name || 'your accommodation'} around ${localTimeLabel(
            advice.leaveAt
          )}. ${describeRoute(advice)} A ${advice.buffer}-minute weather buffer is included. Forecast: ${advice.forecast} (${advice.probability}% precipitation probability).`,
          relatedTrip: trip._id,
          relatedItineraryItem: item._id,
          scheduledFor: clampScheduled(new Date(start.getTime() - 4 * HOUR)),
          dedupeKey: `departure:${item._id}:v2`,
          meta: {
            routeMinutes: advice.routeMinutes,
            trafficDelayMinutes: advice.trafficDelayMinutes,
            liveTraffic: advice.liveTraffic,
            source: advice.source,
            buffer: advice.buffer,
            precipitationProbability: advice.probability,
            leaveAt: advice.leaveAt,
            previousLeaveAt: change.previousLeaveAt || null,
          },
        });
      }
    }
  }

  return true;
};

// Drops reminders that have not fired yet, e.g. after a cancellation or a new time.
// The next sync recreates them if the booking or item is still active.
export const clearUpcomingReminders = (match) =>
  Notification.deleteMany({
    ...match,
    type: { $in: ['booking_reminder', 'itinerary_reminder', 'departure_reminder', 'departure_change'] },
    scheduledFor: { $gt: new Date() },
  });

const clearBookingReminders = (booking) =>
  clearUpcomingReminders({
    $or: [
      { relatedBooking: booking._id },
      ...(booking.itineraryItem ? [{ relatedItineraryItem: booking.itineraryItem }] : []),
    ],
  });

const BOOKING_TEMPLATES = {
  pending: 'bookingRequested',
  confirmed: 'bookingConfirmed',
  cancelled: 'bookingCancelled',
};

const emailBookingStatus = async (booking, status, note) => {
  // Travellers record external bookings themselves, so there is nothing to confirm.
  if (booking.type === 'external') return;
  const user = await User.findById(booking.user);
  if (!user?.isActive || user.travelPreferences?.alertChannels?.email === false) return;
  await queueEmail({
    dedupeKey: `booking:${booking._id}:${status}:${new Date(booking.updatedAt || Date.now()).getTime()}`,
    user: user._id,
    to: user.email,
    template: BOOKING_TEMPLATES[status] || 'bookingStatus',
    data: {
      name: user.name,
      status,
      serviceName: booking.serviceName,
      date: booking.date,
      endDate: booking.endDate,
      startTime: booking.startTime,
      guests: booking.guests,
      totalCost: booking.totalCost,
      currency: booking.currency,
      referenceNumber: booking.referenceNumber,
      note: status === 'cancelled' ? note : '',
    },
  });
};

export const notifyBookingStatus = async (booking, status, note = '') => {
  if (status === 'cancelled') await clearBookingReminders(booking);
  const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);
  await createIfNew(
    {
      _id: booking.user,
      travelPreferences: { alertChannels: { inApp: true } },
      notificationPreferences: {},
    },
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
  await emailBookingStatus(booking, status, note);
};

export const reminderCapabilities = () => ({
  inApp: true,
  calendar: true,
  browserPush: pushConfigured(),
  whatsapp: Boolean(env.whatsapp.enabled && env.whatsapp.phoneNumberId && env.whatsapp.accessToken),
  email: emailConfigured(),
  schedulerEnabled: env.scheduler.enabled,
  liveTraffic: Boolean(env.tomtomApiKey && env.externalApisEnabled),
});
