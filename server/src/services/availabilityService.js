import Booking from '../models/Booking.js';
import { parseDateOnly, toDateOnlyString } from '../utils/dates.js';

const ACTIVE_STATUSES = ['pending', 'confirmed'];

export const getServiceAvailability = async (service, dateString) => {
  const date = parseDateOnly(dateString);
  if (!date) {
    const err = new Error('A valid date (YYYY-MM-DD) is required.');
    err.statusCode = 422;
    throw err;
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  if (date < today) {
    const err = new Error('Availability cannot be requested for a past date.');
    err.statusCode = 422;
    throw err;
  }

  const weekday = date.getUTCDay();
  const dayAllowed = !service.availableDays?.length || service.availableDays.includes(weekday);
  const blackout = (service.blackoutDates || []).includes(dateString);

  const bookings = await Booking.find({
    serviceModel: service.constructor.modelName,
    service: service._id,
    date,
    status: { $in: ACTIVE_STATUSES },
  }).select('startTime status');

  const counts = bookings.reduce((acc, booking) => {
    acc[booking.startTime] = (acc[booking.startTime] || 0) + 1;
    return acc;
  }, {});

  const capacity = service.capacityPerSlot || 1;
  const slots = (service.slotTimes || []).map((time) => {
    const booked = counts[time] || 0;
    return {
      time,
      booked,
      capacity,
      remaining: Math.max(0, capacity - booked),
      available: dayAllowed && !blackout && booked < capacity,
    };
  });

  return {
    date: dateString,
    day: date.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }),
    dayAllowed,
    blackout,
    capacityPerSlot: capacity,
    slots,
  };
};

export const assertSlotAvailable = async ({ serviceModel, service, date, startTime, capacity }) => {
  const dateOnly = parseDateOnly(date);
  if (!dateOnly) {
    const err = new Error('A valid booking date is required.');
    err.statusCode = 422;
    throw err;
  }
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  if (dateOnly < today) {
    const err = new Error('Bookings cannot be made for a past date.');
    err.statusCode = 422;
    throw err;
  }
  const weekday = dateOnly.getUTCDay();
  if (service.availableDays?.length && !service.availableDays.includes(weekday)) {
    const err = new Error('This experience is not offered on the selected day.');
    err.statusCode = 409;
    throw err;
  }
  if ((service.blackoutDates || []).includes(toDateOnlyString(dateOnly))) {
    const err = new Error('This experience is unavailable on the selected date.');
    err.statusCode = 409;
    throw err;
  }
  if (!(service.slotTimes || []).includes(startTime)) {
    const err = new Error('The selected time is not an available slot.');
    err.statusCode = 422;
    throw err;
  }
  const existing = await Booking.countDocuments({
    serviceModel,
    service: service._id,
    date: dateOnly,
    startTime,
    status: { $in: ACTIVE_STATUSES },
  });
  if (existing >= (capacity || service.capacityPerSlot || 1)) {
    const err = new Error('That slot has just been booked. Please choose another time.');
    err.statusCode = 409;
    throw err;
  }
  return true;
};

export const getResortAvailability = async (resort, checkIn, checkOut) => {
  const start = parseDateOnly(checkIn);
  const end = parseDateOnly(checkOut);
  if (!start || !end || end <= start) {
    const err = new Error('Valid check-in and check-out dates are required.');
    err.statusCode = 422;
    throw err;
  }
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  if (start < today) {
    const err = new Error('Check-in cannot be in the past.');
    err.statusCode = 422;
    throw err;
  }
  const overlapping = await Booking.find({
    type: 'resort',
    serviceModel: 'Resort',
    service: resort._id,
    status: { $in: ACTIVE_STATUSES },
    date: { $lt: end },
    endDate: { $gt: start },
  }).select('rooms');
  const roomsBooked = overlapping.reduce((sum, booking) => sum + (booking.rooms || 1), 0);
  const roomsLeft = Math.max(0, (resort.roomsAvailable || 0) - roomsBooked);
  return {
    checkIn,
    checkOut,
    roomsAvailable: resort.roomsAvailable,
    roomsLeft,
    available: roomsLeft > 0,
  };
};
