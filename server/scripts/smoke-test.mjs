/**
 * Voyager API smoke test.
 *
 * Usage:
 *   npm run test:smoke
 *   BASE_URL=http://localhost:5000 npm run test:smoke
 *
 * The API and MongoDB must already be running, and the database should be seeded.
 * The script is read-only apart from authentication (which updates lastLoginAt).
 */

const BASE_URL = process.env.BASE_URL || 'http://localhost:5000';
const TRAVELLER = {
  email: process.env.SMOKE_TRAVELLER_EMAIL || 'traveler@voyager.example',
  password: process.env.SMOKE_TRAVELLER_PASSWORD || 'Traveler123!',
};
const ADMIN = {
  email: process.env.SMOKE_ADMIN_EMAIL || 'admin@voyager.example',
  password: process.env.SMOKE_ADMIN_PASSWORD || 'Admin123!',
};

let passed = 0;
let failed = 0;
const failures = [];

const request = async (path, options = {}) => {
  const response = await fetch(`${BASE_URL}${path}`, options);
  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = text;
  }
  return { response, body, text };
};

const check = async (name, fn) => {
  try {
    await fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (error) {
    failed += 1;
    failures.push({ name, error: error.message });
    console.log(`  FAIL  ${name} - ${error.message}`);
  }
};

const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const expectStatus = async (path, status, options) => {
  const { response, body } = await request(path, options);
  assert(
    response.status === status,
    `${path} returned ${response.status}, expected ${status}: ${
      typeof body === 'string' ? body.slice(0, 120) : JSON.stringify(body).slice(0, 120)
    }`
  );
  return body;
};

const jsonHeaders = (token) => ({
  'Content-Type': 'application/json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

const login = async (credentials) => {
  const body = await expectStatus('/api/auth/login', 200, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(credentials),
  });
  assert(body?.data?.token, 'Login response did not include a token.');
  return body.data;
};

const main = async () => {
  console.log(`Voyager API smoke test - ${BASE_URL}\n`);

  let tripId = null;
  let spaId = null;
  let activityId = null;
  let resortId = null;
  let destinationSlug = null;
  let travellerToken = null;
  let adminToken = null;

  await check('health endpoint responds', async () => {
    const body = await expectStatus('/api/health', 200);
    assert(body.success === true, 'health response was not successful');
  });

  await check('home and public stats load', async () => {
    const home = await expectStatus('/api/home', 200);
    assert(home.data?.destinations?.length >= 3, 'home content is missing destinations');
    const stats = await expectStatus('/api/stats', 200);
    assert(stats.data?.destinations > 0, 'public stats are empty');
  });

  await check('destination list and detail load', async () => {
    const list = await expectStatus('/api/destinations', 200);
    assert(list.data?.length > 0, 'no destinations returned');
    destinationSlug = list.data[0].slug;
    const detail = await expectStatus(`/api/destinations/${destinationSlug}`, 200);
    assert(detail.data?.destination?._id, 'destination detail is missing the destination');
  });

  await check('resort, spa and activity catalogues load', async () => {
    const resorts = await expectStatus('/api/resorts', 200);
    const spas = await expectStatus('/api/spa-services', 200);
    const activities = await expectStatus('/api/activities', 200);
    const experiences = await expectStatus('/api/experiences', 200);
    assert(resorts.data?.length > 0, 'no resorts returned');
    assert(spas.data?.length > 0, 'no spa services returned');
    assert(activities.data?.length > 0, 'no activities returned');
    assert(experiences.data?.length > 0, 'no combined experiences returned');
    resortId = resorts.data[0]._id;
    spaId = spas.data[0]._id;
    activityId = activities.data[0]._id;
  });

  await check('guides load', async () => {
    const list = await expectStatus('/api/guides', 200);
    assert(list.data?.length > 0, 'no guides returned');
    const detail = await expectStatus(`/api/guides/${list.data[0].slug}`, 200);
    assert(detail.data?.guide?._id, 'guide detail is missing the guide');
  });

  await check('availability endpoints load', async () => {
    const date = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
    const checkOut = new Date(Date.now() + 8 * 86400000).toISOString().slice(0, 10);
    const spa = await expectStatus(`/api/spa-services/${spaId}/availability?date=${date}`, 200);
    const activity = await expectStatus(`/api/activities/${activityId}/availability?date=${date}`, 200);
    const resort = await expectStatus(
      `/api/resorts/${resortId}/availability?checkIn=${date}&checkOut=${checkOut}`,
      200
    );
    assert(Array.isArray(spa.data?.slots), 'spa availability did not include slots');
    assert(Array.isArray(activity.data?.slots), 'activity availability did not include slots');
    assert(typeof resort.data?.roomsAvailable === 'number', 'resort availability is incomplete');
  });

  await check('nearby places fall back to labelled demo data', async () => {
    const list = await expectStatus(
      `/api/places/nearby?destination=${encodeURIComponent(destinationSlug)}&radiusKm=8&live=false`,
      200
    );
    assert(Array.isArray(list.data), 'nearby places response was not an array');
    assert(list.meta?.source === 'demo' || list.meta?.source === 'openstreetmap', 'place source missing');
  });

  await check('reviews and public weather load', async () => {
    const reviews = await expectStatus('/api/reviews?limit=5', 200);
    assert(Array.isArray(reviews.data), 'reviews response was not an array');
    const weather = await expectStatus('/api/weather?lat=36.3167&lng=74.65', 200);
    assert(weather.data?.current, 'weather response did not include current conditions');
  });

  await check('protected routes reject anonymous requests', async () => {
    await expectStatus('/api/trips', 401);
    await expectStatus('/api/admin/stats', 401);
  });

  await check('traveller login works', async () => {
    const data = await login(TRAVELLER);
    travellerToken = data.token;
    assert(data.user.role === 'user', 'traveller account should have the user role');
  });

  await check('traveller profile, trips, bookings and notifications load', async () => {
    const me = await expectStatus('/api/auth/me', 200, { headers: jsonHeaders(travellerToken) });
    assert(me.data?.user?.email === TRAVELLER.email, 'profile returned the wrong account');
    const trips = await expectStatus('/api/trips', 200, { headers: jsonHeaders(travellerToken) });
    assert(trips.data?.length > 0, 'seeded traveller has no trips');
    tripId = trips.data[0]._id;
    const trip = await expectStatus(`/api/trips/${tripId}`, 200, { headers: jsonHeaders(travellerToken) });
    assert(Array.isArray(trip.data?.items), 'trip detail did not include itinerary items');
    const bookings = await expectStatus('/api/bookings', 200, { headers: jsonHeaders(travellerToken) });
    assert(bookings.data?.length > 0, 'seeded traveller has no bookings');
    const notifications = await expectStatus('/api/notifications?limit=5', 200, {
      headers: jsonHeaders(travellerToken),
    });
    assert(Array.isArray(notifications.data), 'notifications response was not an array');
    await expectStatus('/api/places/saved', 200, { headers: jsonHeaders(travellerToken) });
  });

  await check('traveller weather and calendar exports load', async () => {
    const weather = await expectStatus(`/api/trips/${tripId}/weather`, 200, {
      headers: jsonHeaders(travellerToken),
    });
    assert(weather.data?.weather?.current, 'trip weather did not include current conditions');
    const tripCalendar = await request(`/api/trips/${tripId}/calendar.ics`, {
      headers: jsonHeaders(travellerToken),
    });
    assert(tripCalendar.response.status === 200, 'trip calendar returned a non-200 status');
    assert(tripCalendar.text.includes('BEGIN:VCALENDAR'), 'trip calendar is not valid ICS');
    const notificationCalendar = await request('/api/notifications/calendar.ics', {
      headers: jsonHeaders(travellerToken),
    });
    assert(notificationCalendar.response.status === 200, 'notification calendar returned a non-200 status');
    assert(notificationCalendar.text.includes('BEGIN:VCALENDAR'), 'notification calendar is not valid ICS');
  });

  await check('traveller cannot open admin endpoints', async () => {
    await expectStatus('/api/admin/stats', 403, { headers: jsonHeaders(travellerToken) });
  });

  await check('admin login and dashboard load', async () => {
    const data = await login(ADMIN);
    adminToken = data.token;
    assert(data.user.role === 'admin', 'admin account should have the admin role');
    const stats = await expectStatus('/api/admin/stats', 200, { headers: jsonHeaders(adminToken) });
    assert(stats.data?.counts?.destinations > 0, 'admin stats are missing counts');
  });

  await check('admin management lists load', async () => {
    const paths = [
      '/api/admin/users',
      '/api/admin/destinations',
      '/api/admin/resorts',
      '/api/admin/spa-services',
      '/api/admin/activities',
      '/api/admin/places',
      '/api/admin/guides',
      '/api/admin/bookings',
      '/api/admin/reviews',
      '/api/admin/contact-messages',
    ];
    for (const path of paths) {
      const result = await request(path, { headers: jsonHeaders(adminToken) });
      assert(result.response.status === 200, `${path} returned ${result.response.status}`);
    }
  });

  console.log(`\n${passed} passed, ${failed} failed.`);
  if (failed) {
    console.error('\nFailures:');
    for (const failure of failures) console.error(`- ${failure.name}: ${failure.error}`);
    process.exitCode = 1;
  }
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
