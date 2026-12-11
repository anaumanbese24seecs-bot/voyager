/* Voyager Assignment 3 acceptance test
 * Exercises the running API against a seeded database. It creates a temporary
 * user/trip/booking/review and removes them again so the demo data is left
 * clean. Run with: node scripts/acceptance-test.mjs
 */
const BASE = process.env.BASE_URL || 'http://localhost:5000/api';
const stamp = Date.now();
const email = `acceptance.${stamp}@voyager.example`;
const password = 'Acceptance123!';
const results = [];

const request = async (method, path, { token, body } = {}) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status, json };
};

const test = async (id, requirement, expected, run) => {
  try {
    const actual = await run();
    const pass =
      typeof expected === 'function' ? expected(actual) : actual === expected;
    results.push({ id, requirement, expected: String(expected.description || expected), actual: String(actual), detail: actual, status: pass ? 'PASS' : 'FAIL' });
  } catch (error) {
    results.push({ id, requirement, expected: String(expected.description || expected), actual: `ERROR: ${error.message}`, status: 'FAIL' });
  }
};

const main = async () => {
  let token = '';
  let adminToken = '';
  let tripId = '';
  let itemId = '';
  let bookingId = '';
  let reviewId = '';
  let destinationId = '';
  let contactId = '';
  let travelerToken = '';

  await test('T01', 'Reliability', (v) => v.status === 200 && v.json?.success === true, async () => {
    const r = await request('GET', '/health');
    return { status: r.status, json: r.json };
  });

  await test('T02', 'FR2 Registration', (v) => v === 201, async () => {
    const r = await request('POST', '/auth/register', { body: { name: 'Acceptance Tester', email, password, phone: '+92 300 0000000' } });
    token = r.json?.data?.token || '';
    return r.status;
  });

  await test('T03', 'FR2 Login', (v) => v === 200, async () => {
    const r = await request('POST', '/auth/login', { body: { email, password } });
    token = r.json?.data?.token || token;
    return r.status;
  });

  await test('T04', 'FR2 Profile read', (v) => v === 200, async () => {
    const r = await request('GET', '/auth/me', { token });
    return r.status;
  });

  await test('T05', 'FR2 Profile budget persistence', (v) => v?.max === 175000, async () => {
    await request('PUT', '/auth/me', { token, body: { budgetPreference: { min: 50000, max: 175000, currency: 'PKR' } } });
    const r = await request('GET', '/auth/me', { token });
    return r.json?.data?.user?.budgetPreference;
  });

  await test('T06', 'FR2 Budget validation', (v) => v === 422, async () => {
    const r = await request('PUT', '/auth/me', { token, body: { budgetPreference: { min: 200000, max: 100000 } } });
    return r.status;
  });

  await test('T07', 'FR1 Public discovery', (v) => v?.count > 0, async () => {
    const r = await request('GET', '/destinations?limit=5');
    return { count: r.json?.data?.length, status: r.status };
  });

  await test('T08', 'FR6 Search/filter', (v) => v?.count > 0, async () => {
    const r = await request('GET', '/destinations?q=hunza');
    destinationId = r.json?.data?.[0]?._id || '';
    return { count: r.json?.data?.length, status: r.status };
  });

  await test('T09', 'FR1 Resort listing', (v) => v?.count > 0, async () => {
    const r = await request('GET', '/resorts?limit=5');
    return { count: r.json?.data?.length, status: r.status };
  });

  await test('T10', 'FR1 Experience listing', (v) => v?.count > 0, async () => {
    const r = await request('GET', '/experiences?limit=5');
    return { count: r.json?.data?.length, status: r.status };
  });

  await test('T11', 'FR3 Create trip', (v) => v === 201, async () => {
    const start = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
    const end = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
    const r = await request('POST', '/trips', {
      token,
      body: { title: 'Acceptance Test Trip', destination: destinationId, startDate: start, endDate: end, totalBudget: 80000 },
    });
    tripId = r.json?.data?._id || '';
    return r.status;
  });

  await test('T12', 'FR3 Trip dashboard data', (v) => v?.status === 200 && v?.hasItems === true, async () => {
    const r = await request('GET', `/trips/${tripId}`, { token });
    return { status: r.status, hasItems: Array.isArray(r.json?.data?.items), tripId, message: r.json?.message, dataKeys: r.json?.data ? Object.keys(r.json.data) : null };
  });

  await test('T13', 'FR3 Add itinerary item', (v) => v === 201, async () => {
    const r = await request('POST', `/trips/${tripId}/items`, {
      token,
      body: { date: new Date(Date.now() + 11 * 86400000).toISOString().slice(0, 10), startTime: '10:00', endTime: '11:00', title: 'Acceptance walk', type: 'activity', estimatedCost: 1200, expenseCategory: 'activity', status: 'planned' },
    });
    itemId = r.json?.data?._id || r.json?.data?.item?._id || '';
    return r.status;
  });

  await test('T14', 'FR12 Update itinerary item', (v) => v === 200, async () => {
    const r = await request('PUT', `/trips/${tripId}/items/${itemId}`, {
      token,
      body: { title: 'Acceptance walk (edited)', startTime: '11:00', endTime: '12:00', estimatedCost: 1500, status: 'confirmed' },
    });
    return r.status;
  });

  await test('T15', 'FR12 Cancel itinerary item', (v) => v === 200, async () => {
    const r = await request('DELETE', `/trips/${tripId}/items/${itemId}`, { token });
    return r.status;
  });

  await test('T16', 'FR4 Booking creates itinerary item', (v) => v?.status === 201 && v?.linked === true, async () => {
    const date = new Date(Date.now() + 12 * 86400000).toISOString().slice(0, 10);
    const r = await request('POST', '/bookings', {
      token,
      body: { type: 'external', tripId, serviceName: 'Acceptance transfer', provider: 'Other', date, startTime: '09:00', endTime: '10:00', guests: 1, totalCost: 900, notes: 'Acceptance test' },
    });
    bookingId = r.json?.data?.booking?._id || '';
    const detail = await request('GET', `/trips/${tripId}`, { token });
    const linked = (detail.json?.data?.items || []).some((i) => String(i.booking) === String(bookingId));
    return { status: r.status, linked, bookingId, message: r.json?.message };
  });

  await test('T17', 'FR4 Cancel booking syncs itinerary', (v) => v?.status === 200 && v?.itemStatus === 'cancelled', async () => {
    const r = await request('PATCH', `/bookings/${bookingId}/cancel`, { token, body: { reason: 'Acceptance test cleanup' } });
    const detail = await request('GET', `/trips/${tripId}`, { token });
    const item = (detail.json?.data?.items || []).find((i) => String(i.booking) === String(bookingId));
    return { status: r.status, itemStatus: item?.status };
  });

  await test('T18', 'FR10 Review gating without completed booking', (v) => v === 403, async () => {
    const acts = await request('GET', '/activities?limit=5');
    const activityId = acts.json?.data?.[0]?._id;
    const r = await request('POST', '/reviews', { token, body: { targetType: 'Activity', targetId: activityId, rating: 5, body: 'This should be rejected.' } });
    return r.status;
  });

  await test('T19', 'FR10 Review open target', (v) => v === 201, async () => {
    const r = await request('POST', '/reviews', { token, body: { targetType: 'Destination', targetId: destinationId, rating: 4, body: 'An acceptance test review of a destination.' } });
    reviewId = r.json?.data?._id || '';
    return r.status;
  });

  await test('T20', 'FR10 Duplicate review prevented', (v) => v === 409, async () => {
    const r = await request('POST', '/reviews', { token, body: { targetType: 'Destination', targetId: destinationId, rating: 5, body: 'A duplicate review attempt.' } });
    return r.status;
  });

  await test('T21', 'FR2 Unauthenticated trip access blocked', (v) => v === 401, async () => {
    const r = await request('GET', '/trips');
    return r.status;
  });

  await test('T22', 'Security Cross-user trip access blocked', (v) => v === 404, async () => {
    const traveler = await request('POST', '/auth/login', { body: { email: 'traveler@voyager.example', password: 'Traveler123!' } });
    travelerToken = traveler.json?.data?.token || '';
    const trips = await request('GET', '/trips', { token: travelerToken });
    const otherTrip = trips.json?.data?.[0]?._id;
    const r = await request('GET', `/trips/${otherTrip}`, { token });
    return r.status;
  });

  await test('T23', 'FR10 Completed trip eligibility', (v) => v?.allowed === true, async () => {
    const trips = await request('GET', '/trips', { token: travelerToken });
    const completed = trips.json?.data?.find((t) => t.status === 'completed');
    const r = await request('GET', `/reviews/eligibility?targetType=Trip&targetId=${completed?._id}`, { token: travelerToken });
    return r.json?.data;
  });

  await test('T24', 'FR8 Notification sync', (v) => v > 0, async () => {
    const r = await request('POST', '/notifications/sync', { token: travelerToken });
    return (r.json?.data || []).length;
  });

  await test('T25', 'FR8 Reminder capabilities', (v) => v?.inApp === true && v?.calendar === true, async () => {
    const r = await request('GET', '/notifications/capabilities', { token: travelerToken });
    return r.json?.data;
  });

  await test('T26', 'FR8 Push public key', (v) => typeof v === 'string' && v.length > 20, async () => {
    const r = await request('GET', '/notifications/push/public-key', { token: travelerToken });
    return r.json?.data?.publicKey;
  });

  await test('T27', 'FR8 Push failure is reported', (v) => v === 409 || v === 502, async () => {
    const r = await request('POST', '/notifications/push/test', { token: travelerToken });
    return r.status;
  });

  await test('T28', 'FR11 Admin statistics', (v) => v === 200, async () => {
    const login = await request('POST', '/auth/login', { body: { email: 'admin@voyager.example', password: 'Admin123!' } });
    adminToken = login.json?.data?.token || '';
    const r = await request('GET', '/admin/stats', { token: adminToken });
    return r.status;
  });

  await test('T29', 'Security Admin-only route blocked', (v) => v === 403, async () => {
    const r = await request('GET', '/admin/stats', { token });
    return r.status;
  });

  await test('T30', 'FR11 Admin booking list', (v) => v === 200, async () => {
    const r = await request('GET', '/admin/bookings?limit=5', { token: adminToken });
    return r.status;
  });

  await test('T31', 'Contact form persistence', (v) => v === 201, async () => {
    const r = await request('POST', '/contact', { body: { name: 'Acceptance Tester', email, phone: '+92 300 0000000', subject: 'Acceptance test', message: 'This message is created by the acceptance test and removed afterwards.' } });
    contactId = r.json?.data?.id || r.json?.data?._id || '';
    return r.status;
  });

  await test('T32', 'Admin contact inbox', (v) => v?.found === true, async () => {
    const r = await request('GET', '/admin/contact-messages?limit=50', { token: adminToken });
    return { status: r.status, found: (r.json?.data || []).some((m) => String(m._id) === String(contactId)) };
  });

  // Cleanup
  if (reviewId) await request('DELETE', `/reviews/${reviewId}`, { token });
  if (tripId) await request('DELETE', `/trips/${tripId}`, { token });
  if (contactId) await request('DELETE', `/admin/contact-messages/${contactId}`, { token: adminToken });

  const failed = results.filter((r) => r.status === 'FAIL');
  for (const r of results) {
    console.log(`${r.status} | ${r.id} | ${r.requirement} | expected: ${r.expected} | actual: ${r.actual}`);
  }
  for (const r of results.filter((x) => x.status === 'FAIL')) {
    console.log(`DEBUG ${r.id}: ${JSON.stringify(r.detail)}`);
  }
  console.log(`\n${results.length - failed.length}/${results.length} passed, ${failed.length} failed.`);
  if (failed.length) process.exitCode = 1;
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
