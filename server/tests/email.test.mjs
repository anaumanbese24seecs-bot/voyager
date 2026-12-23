import assert from 'node:assert/strict';
import { after, before, beforeEach, mock, test } from 'node:test';
import webpush from 'web-push';
import { call, CRON_SECRET, emailTo, gmail, signUp, start, stop, tokenIn, waitFor } from './helpers.mjs';

const models = {};
let traveller;
let tour;
let admin;
const DAY = 86400000;
const day = (n) => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
const book = (token, date = day(20), extra = {}) =>
  call('POST', '/bookings', { token, body: { type: 'activity', serviceId: tour._id, date, startTime: '08:00', guests: 2, ...extra } });
const settled = (filter) =>
  waitFor(async () => {
    const row = await models.EmailMessage.findOne(filter);
    return row && !['pending', 'sending'].includes(row.status) && row;
  }, 'email outcome');

before(async () => {
  await start();
  for (const name of ['User', 'Activity', 'Booking', 'EmailMessage', 'Notification', 'PushSubscription', 'Trip']) {
    models[name] = (await import(`../src/models/${name}.js`)).default;
  }
  tour = await models.Activity.create({
    name: 'Test <Tour> & More', slug: 'test-tour', description: 'd', durationMinutes: 3420, price: 1000,
    location: 'Hunza', slotTimes: ['08:00'], capacityPerSlot: 50,
  });
  traveller = await signUp();
  await call('POST', '/auth/verify-email', { body: { token: tokenIn(await emailTo(traveller.email, 'Confirm')) } });
  admin = await signUp();
  await models.User.updateOne({ _id: admin.id }, { role: 'admin', emailVerified: true });
});
beforeEach(() => {
  gmail.respond = null;
});
after(stop);

test('an unverified user cannot book, a verified user can', async () => {
  const unverified = await signUp();
  assert.equal((await book(unverified.token)).status, 403);
  assert.equal((await book(traveller.token)).status, 201);
});

test('booking emails follow each status once', async () => {
  const { data } = await book(traveller.token, day(21));
  const id = data.booking._id;
  assert.equal(data.booking.endDate.slice(0, 10), day(23), 'a three-day tour ends two days later');
  const requested = await emailTo(traveller.email, 'request received');
  assert.match(requested.html, /Test &lt;Tour&gt; &amp; More/, 'names are escaped');
  assert.match(requested.text, /PKR 2,000/);

  await call('PATCH', `/admin/bookings/${id}/status`, { token: admin.token, body: { status: 'confirmed' } });
  await call('PATCH', `/admin/bookings/${id}/status`, { token: admin.token, body: { status: 'confirmed' } });
  await emailTo(traveller.email, 'Booking confirmed');
  const cancelled = await call('PATCH', `/bookings/${id}/cancel`, { token: traveller.token, body: { reason: 'Changed plans' } });
  assert.equal(cancelled.status, 200);
  await emailTo(traveller.email, 'Booking cancelled');
  const rows = await models.EmailMessage.find({ dedupeKey: new RegExp(id) });
  assert.deepEqual(rows.map((r) => r.template).sort(), ['bookingCancelled', 'bookingConfirmed', 'bookingRequested']);
});

test('a Gmail failure never breaks a booking and is never reported as sent', async () => {
  gmail.respond = () => Response.json({ error: { status: 'PERMISSION_DENIED' } }, { status: 403 });
  const { status, data } = await book(traveller.token, day(25));
  assert.equal(status, 201);
  const row = await settled({ dedupeKey: new RegExp(data.booking._id) });
  assert.equal(row.status, 'failed');
  assert.equal(row.sentAt, undefined);
  assert.ok(await models.Booking.exists({ _id: data.booking._id }));
});

test('temporary failures are retried; an unclear outcome is not, to avoid duplicates', async () => {
  const { queueEmail, processPendingEmails } = await import('../src/services/emailService.js');
  const base = { to: 'someone@voyager-mail.dev', template: 'contactReceived', wait: true };
  gmail.respond = () => Response.json({}, { status: 503 });
  assert.equal((await queueEmail({ ...base, dedupeKey: 'retry' })).status, 'pending');
  gmail.respond = null;
  await models.EmailMessage.updateOne({ dedupeKey: 'retry' }, { nextAttemptAt: new Date(0) });
  await processPendingEmails();
  assert.equal((await models.EmailMessage.findOne({ dedupeKey: 'retry' })).status, 'sent');

  gmail.respond = () => new Error('connection dropped');
  assert.equal((await queueEmail({ ...base, dedupeKey: 'unclear' })).status, 'failed');
});

test('the same event is emailed once, even in parallel', async () => {
  const { queueEmail } = await import('../src/services/emailService.js');
  const count = gmail.sent.length;
  await Promise.all(
    Array.from({ length: 6 }, () => queueEmail({ dedupeKey: 'once', to: 'once@voyager-mail.dev', template: 'contactReceived', wait: true }))
  );
  await settled({ dedupeKey: 'once' });
  assert.equal(gmail.sent.length, count + 1);
});

test('demo addresses are never emailed and header injection is refused', async () => {
  const { queueEmail, isUndeliverable } = await import('../src/services/emailService.js');
  const { buildMime } = await import('../src/services/gmailClient.js');
  const row = await queueEmail({ dedupeKey: 'demo', to: 'ayesha@demo.voyager.example', template: 'welcome', wait: true });
  assert.equal(row.status, 'skipped');
  assert.equal(isUndeliverable('person@gmail.com'), false);
  const message = { subject: 'Hi\r\nBcc: x@y.dev', html: 'h', text: 't' };
  assert.throws(() => buildMime({ ...message, to: 'a@b.dev\r\nBcc: c@d.dev' }));
  assert.doesNotMatch(buildMime({ ...message, to: 'a@b.dev' }), /^Bcc:/m);
});

test('contact form saves the message and sends an acknowledgement', async () => {
  const body = { name: 'Buy pills', email: 'writer@voyager-mail.dev', phone: '+92 300 0000000', subject: 'Buy pills', message: 'Buy pills now, please and thanks.' };
  assert.equal((await call('POST', '/contact', { body })).status, 201);
  const message = await emailTo(body.email, 'received your message');
  assert.doesNotMatch(message.text, /pills/, 'visitor text is not echoed to an unconfirmed address');
});

test('reminder job is protected, emails due reminders once and creates upcoming ones', async () => {
  assert.equal((await call('POST', '/internal/reminders/run')).status, 404);
  assert.equal((await call('POST', '/internal/reminders/run', { headers: { 'X-Cron-Secret': 'wrong' } })).status, 404);
  const run = () => call('POST', '/internal/reminders/run', { headers: { 'X-Cron-Secret': CRON_SECRET } });

  const { data } = await book(traveller.token, day(3));
  const first = await run();
  assert.equal(first.status, 200);
  assert.equal(first.data.userErrors, 0);
  const upcoming = await models.Notification.find({ relatedBooking: data.booking._id, type: 'booking_reminder' });
  assert.ok(upcoming.length > 0, 'created without the traveller opening the site');
  assert.ok(upcoming.some((n) => n.channels.some((c) => c.channel === 'email' && c.status === 'pending')));

  await models.Notification.updateMany({ _id: upcoming[0]._id }, { scheduledFor: new Date(Date.now() - 60000) });
  const isReminder = (m) => m.to === traveller.email && m.subject === upcoming[0].title;
  await run();
  await run();
  assert.equal(gmail.sent.filter(isReminder).length, 1);
});

test('browser push still delivers and records the outcome', async () => {
  const { env } = await import('../src/config/env.js');
  const keys = webpush.generateVAPIDKeys();
  Object.assign(env.vapid, keys);
  const send = mock.method(webpush, 'sendNotification', async () => ({ statusCode: 201 }));
  const { processDueNotifications } = await import('../src/services/notificationScheduler.js');
  await models.PushSubscription.create({ user: traveller.id, endpoint: 'https://push.test/1', keys: { p256dh: 'a', auth: 'b' } });
  const note = await models.Notification.create({
    user: traveller.id, type: 'system', title: 'Push', body: 'b', scheduledFor: new Date(), dedupeKey: 'push',
    channels: [{ channel: 'browserPush', status: 'pending' }],
  });
  await processDueNotifications();
  assert.ok(send.mock.callCount() >= 1);
  assert.equal((await models.Notification.findById(note._id)).channels[0].status, 'sent');
  send.mock.restore();
  Object.assign(env.vapid, { publicKey: '', privateKey: '' });
});
