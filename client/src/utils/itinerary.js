import api from '../api/client';
import { isoDate } from './format';

export const tripDays = (startDate, endDate) => {
  const days = [];
  const cursor = new Date(`${isoDate(startDate)}T00:00:00Z`);
  const end = new Date(`${isoDate(endDate)}T00:00:00Z`);
  let number = 1;
  while (cursor <= end && number <= 90) {
    days.push({ number, date: isoDate(cursor) });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
    number += 1;
  }
  return days;
};

export const longDay = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });

export const shortDay = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  });

export const tripPhase = (trip) => {
  if (trip.status === 'cancelled') return 'cancelled';
  if (trip.status === 'completed' || isoDate(trip.endDate) < isoDate()) return 'past';
  return 'upcoming';
};

export const STATUS_LABELS = {
  planning: 'Planning',
  upcoming: 'Upcoming',
  active: 'Travelling now',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

/*
 * Copies a destination's suggested itinerary into a real trip using the
 * existing itinerary-item API. Days beyond the trip's length are skipped.
 */
export async function applySuggestedItinerary(tripId, days, itinerary) {
  let added = 0;
  let skipped = 0;
  for (const sample of itinerary) {
    const target = days[sample.day - 1];
    if (!target) {
      skipped += sample.stops.length;
      continue;
    }
    for (const stop of sample.stops) {
      try {
        // Sequential requests keep the itinerary order predictable.
        // eslint-disable-next-line no-await-in-loop
        await api.post(`/trips/${tripId}/items`, {
          title: stop.place,
          date: target.date,
          startTime: stop.time,
          type: 'place',
          location: { name: stop.place },
          estimatedCost: 0,
          expenseCategory: 'other',
          status: 'planned',
          notes: `${stop.activity}. Suggested by Voyager — check details before you travel.`,
        });
        added += 1;
      } catch {
        skipped += 1;
      }
    }
  }
  return { added, skipped };
}
