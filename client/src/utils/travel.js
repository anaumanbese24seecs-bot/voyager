import { isoDate } from './format';

// Verified public entry points. Voyager does not process bookings or payments.
export const SKYSCANNER_URL = 'https://www.skyscanner.net/';
export const bookingSearchUrl = (query) =>
  `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(query)}`;

const compact = (value) => value.replace(/-/g, '');

const addMinutes = (date, time, minutes) => {
  const [hours, mins] = time.split(':').map(Number);
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCMinutes(hours * 60 + mins + minutes);
  return value.toISOString().slice(0, 16).replace(/[-:]/g, '');
};

const nextDay = (date) => {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + 1);
  return isoDate(value);
};

/*
 * Builds a Google Calendar "create event" link. This opens a prefilled event for
 * the user to confirm — it is not an API integration and nothing syncs back.
 */
export const googleCalendarUrl = ({ title, date, endDate, startTime, endTime, details = '', location = '' }) => {
  let dates;
  if (startTime) {
    const start = `${compact(date)}T${startTime.replace(':', '')}00`;
    const end = endTime ? `${compact(date)}T${endTime.replace(':', '')}00` : `${addMinutes(date, startTime, 90)}00`;
    dates = `${start}/${end}`;
  } else {
    dates = `${compact(date)}/${compact(nextDay(endDate || date))}`;
  }
  const params = new URLSearchParams({ action: 'TEMPLATE', text: title, dates, details, location });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};
