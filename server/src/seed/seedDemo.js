import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import Activity from '../models/Activity.js';
import Booking from '../models/Booking.js';
import Destination from '../models/Destination.js';
import ItineraryItem from '../models/ItineraryItem.js';
import Notification from '../models/Notification.js';
import Place from '../models/Place.js';
import Review from '../models/Review.js';
import Trip from '../models/Trip.js';
import User from '../models/User.js';
import { recalculateTargetRating } from '../services/ratingService.js';
import { addMinutesToTime, formatDate, startOfDayUTC } from '../utils/dates.js';
import { writeConfirmed } from '../utils/scriptTarget.js';
import { BOOKINGS, CUSTOMERS, DESTINATIONS, PLACES, REVIEWS, TOURS } from './demoData.js';

// Adds fictional demo data. It only inserts records that are missing: it never updates or
// deletes anything, never emails or notifies anyone, and never runs on server start.
// Dry run by default. To write: npm run seed:demo -- --confirm=<database name>

const DOMAIN = 'demo.voyager.example';
const DAY = 86400000;
const image = (file) => `/images/${file}`;

// The same key always gives the same id, which is what makes reruns safe.
const idFor = (key) =>
  new mongoose.Types.ObjectId(crypto.createHash('sha256').update(`voyager-demo:${key}`).digest('hex').slice(0, 24));

const demoPassword = (name) => {
  const value = process.env[name] || '';
  if (value.length < 10 || Buffer.byteLength(value) > 72 || !/[a-z]/.test(value) || !/[A-Z]/.test(value) || !/[0-9]/.test(value)) {
    throw new Error(`Set ${name} to 10-72 characters with upper case, lower case and a number.`);
  }
  return value;
};

// Moves to the next weekday the tour runs on (or the previous one, for past bookings).
const tourDate = (offset, weekdays) => {
  const date = startOfDayUTC(new Date(Date.now() + offset * DAY));
  while (!weekdays.includes(date.getUTCDay())) date.setUTCDate(date.getUTCDate() + (offset < 0 ? -1 : 1));
  return date;
};

const buildRecords = async (passwordHashes) => {
  const slugs = DESTINATIONS.map(([slug]) => slug);
  const existing = await Destination.find({ slug: { $in: slugs } }).select('slug');
  const destinationIds = Object.fromEntries(slugs.map((slug) => [slug, idFor(`destination:${slug}`)]));
  existing.forEach((doc) => {
    destinationIds[doc.slug] = doc._id;
  });

  const destinations = DESTINATIONS.map(
    ([slug, name, country, region, tagline, description, file, bestSeason, fromPricePKR, lat, lng, tags]) => ({
      _id: destinationIds[slug], slug, name, country, region, tagline, description, bestSeason, fromPricePKR, tags,
      heroImage: image(file), gallery: [image(file)], coordinates: { lat, lng },
    })
  );
  const place = Object.fromEntries(destinations.map((d) => [d.slug, d]));

  const tours = TOURS.map(
    ([slug, name, destination, days, price, difficulty, capacityPerSlot, file, availableDays, shortDescription, itinerary, includes]) => ({
      _id: idFor(`tour:${slug}`), slug, name, price, difficulty, capacityPerSlot, availableDays, shortDescription, includes,
      category: difficulty === 'Not applicable' ? 'Dining' : 'Outdoor',
      description: `${shortDescription} ${itinerary.map((text, i) => (itinerary.length > 1 ? `Day ${i + 1}: ${text}` : text)).join(' ')}`,
      // A multi-day tour starts at 08:00 on day one and ends at 17:00 on the last day.
      durationMinutes: days >= 1 ? (days - 1) * 1440 + 540 : Math.round((days * 1440) / 30) * 30,
      location: `${place[destination].name}, ${place[destination].country}`,
      image: image(file), gallery: [image(file)],
      destination: destinationIds[destination], coordinates: place[destination].coordinates, slotTimes: ['08:00'],
    })
  );
  const tour = Object.fromEntries(tours.map((t) => [t.slug, t]));
  const userId = (key) => idFor(`user:${key}`);

  const placeId = (index) => idFor(`place:${PLACES[index % PLACES.length][0]}`);
  const saved = CUSTOMERS.map((_, i) => [placeId(i), placeId(i + 3), placeId(i + 5)]);
  const places = PLACES.map(([name, category, destination, lat, lng, file, description], i) => ({
    _id: placeId(i), name, category, description, destination: destinationIds[destination], coordinates: { lat, lng },
    address: `${place[destination].name}, ${place[destination].region}`, image: image(file), source: 'demo', isDemo: true,
    savedBy: CUSTOMERS.filter((_c, c) => saved[c].some((id) => id.equals(placeId(i)))).map(([key]) => userId(key)),
  }));

  const users = CUSTOMERS.map(([key, name, interests, dietary], i) => ({
    _id: userId(key), name, email: `${key}@${DOMAIN}`, role: 'user', passwordHash: passwordHashes.user,
    bio: 'Fictional demo account.', emailVerified: true, savedPlaces: saved[i],
    travelPreferences: { interests, dietary, alertChannels: { inApp: true, calendar: true, email: false } },
  }));
  users.push({
    _id: userId('admin'), name: 'Demo Administrator', email: `admin@${DOMAIN}`, role: 'admin',
    passwordHash: passwordHashes.admin, bio: 'Fictional demo account.', emailVerified: true,
    travelPreferences: { alertChannels: { inApp: true, calendar: true, email: false } },
  });

  const trips = [];
  const items = [];
  const notifications = [];
  const bookings = BOOKINGS.map(([customer, slug, offset, guests, status, inTrip]) => {
    const key = `${customer}:${slug}`;
    const service = tour[slug];
    const date = tourDate(offset, service.availableDays);
    const extraDays = Math.floor(service.durationMinutes / 1440);
    const endDate = extraDays ? new Date(date.getTime() + extraDays * DAY) : undefined;
    const booking = {
      _id: idFor(`booking:${key}`), user: userId(customer), type: 'activity', provider: 'Voyager',
      serviceModel: 'Activity', service: service._id, serviceName: service.name, destination: service.destination,
      date, endDate, startTime: '08:00', endTime: addMinutesToTime('08:00', service.durationMinutes),
      guests, totalCost: service.price * guests, status,
      referenceNumber: `DEMO-${String(idFor(`reference:${key}`)).slice(0, 8).toUpperCase()}`, notes: 'Demo booking.',
      ...(status === 'cancelled' ? { cancelledAt: new Date(), cancellationReason: 'Travel dates changed.' } : {}),
    };
    if (inTrip) {
      const tripId = idFor(`trip:${customer}`);
      const itemId = idFor(`item:${key}`);
      booking.trip = tripId;
      booking.itineraryItem = itemId;
      let trip = trips.find((t) => t._id.equals(tripId));
      if (!trip) {
        const destination = destinations.find((d) => d._id.equals(service.destination));
        trip = {
          _id: tripId, user: userId(customer), title: `${destination.name} journey`, destination: destination._id,
          startDate: date, endDate: endDate || date, totalBudget: 0, coverImage: destination.heroImage,
          status: 'upcoming', notes: 'Demo trip.',
        };
        trips.push(trip);
      }
      const last = endDate || date;
      if (date < trip.startDate) trip.startDate = date;
      if (last > trip.endDate) trip.endDate = last;
      trip.totalBudget += Math.ceil((booking.totalCost * 1.3) / 1000) * 1000;
      items.push({
        _id: itemId, trip: tripId, user: userId(customer), booking: booking._id, date, startTime: '08:00',
        endTime: booking.endTime, title: service.name, type: 'activity', estimatedCost: booking.totalCost,
        expenseCategory: 'activity', status, sourceModel: 'Activity', sourceId: service._id,
        location: { name: service.location, address: service.location, coordinates: service.coordinates },
      });
    }
    notifications.push({
      _id: idFor(`notification:${key}`), user: userId(customer), type: 'booking_update',
      title: `Booking ${status}: ${service.name}`,
      body: `Your booking for ${formatDate(date)} is ${status}. This is demo data.`,
      relatedBooking: booking._id, relatedTrip: booking.trip, scheduledFor: new Date(Date.now() - DAY),
      readAt: offset < 0 ? new Date() : null, dedupeKey: `demo:${key}`, meta: { status },
      // In-app only, so the scheduler has nothing to send.
      channels: [{ channel: 'inApp', status: 'sent', sentAt: new Date(), attempts: 1, detail: 'Demo notification.' }],
    });
    return booking;
  });

  const reviews = REVIEWS.map(([customer, slug, rating, title, body]) => ({
    _id: idFor(`review:${customer}:${slug}`), user: userId(customer), targetType: 'Activity', target: tour[slug]._id,
    rating, title, body,
  }));

  return [
    [User, users],
    [Destination, destinations],
    [Place, places],
    [Activity, tours],
    [Trip, trips],
    [ItineraryItem, items],
    [Booking, bookings],
    [Review, reviews],
    [Notification, notifications],
  ];
};

const run = async () => {
  await connectDB(env.mongoUri);
  const writing = writeConfirmed();
  const passwordHashes = { user: 'dry-run', admin: 'dry-run' };
  if (writing) {
    // Same hashing as registration (bcrypt, 12 rounds).
    passwordHashes.user = await bcrypt.hash(demoPassword('DEMO_USER_PASSWORD'), 12);
    passwordHashes.admin = await bcrypt.hash(demoPassword('DEMO_ADMIN_PASSWORD'), 12);
  }
  const groups = await buildRecords(passwordHashes);

  // Check everything before writing anything.
  const plan = [];
  for (const [Model, records] of groups) {
    const present = new Set((await Model.find({ _id: { $in: records.map((r) => r._id) } }).distinct('_id')).map(String));
    const missing = records.filter((record) => !present.has(String(record._id))).map((record) => new Model(record));
    for (const doc of missing) await doc.validate();
    for (const field of ['email', 'slug', 'dedupeKey']) {
      const values = Model.schema.path(field)?.options.unique ? missing.map((doc) => doc[field]) : [];
      const clash = values.length && (await Model.findOne({ [field]: { $in: values } }));
      if (clash) throw new Error(`${Model.modelName} "${clash[field]}" already exists and is not a demo record. Nothing was changed.`);
    }
    plan.push([Model, records, missing]);
  }

  for (const [Model, records, missing] of plan) {
    if (writing && missing.length) await Model.insertMany(missing);
    console.log(
      `${Model.collection.name.padEnd(16)} ${String(missing.length).padStart(3)} ${writing ? 'added' : 'would be added'}, ${records.length - missing.length} already there`
    );
  }

  if (!writing) {
    console.log(`\nDry run: nothing was changed. To write, run:\n  npm run seed:demo -- --confirm=${mongoose.connection.name}`);
    return;
  }
  const reviewed = new Set(plan.find(([Model]) => Model === Review)[2].map((doc) => String(doc.target)));
  for (const target of reviewed) await recalculateTargetRating('Activity', target);
  console.log(`\nDone. Demo accounts use @${DOMAIN} addresses, for example ayesha@${DOMAIN} and admin@${DOMAIN}.`);
};

run()
  .catch((error) => {
    console.error('Demo seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());
