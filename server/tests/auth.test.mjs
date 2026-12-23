import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, test } from 'node:test';
import jwt from 'jsonwebtoken';
import { call, emailTo, gmail, PASSWORD, signUp, start, stop, tokenIn, waitFor } from './helpers.mjs';

let User;
let AuthToken;
before(async () => {
  await start();
  User = (await import('../src/models/User.js')).default;
  AuthToken = (await import('../src/models/AuthToken.js')).default;
});
after(stop);

test('opening the API address leads to the website', async () => {
  const { default: app } = await import('../src/app.js');
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const response = await fetch(`http://127.0.0.1:${server.address().port}/`, { redirect: 'manual' });
  assert.deepEqual([response.status, response.headers.get('location')], [302, 'https://voyager.test']);
  server.close();
  server.closeAllConnections();
});

test('registration hashes the password and never returns it', async () => {
  const { email, result, id } = await signUp({ role: 'admin' });
  assert.equal(result.status, 201);
  assert.equal(result.data.user.role, 'user', 'nobody can make themselves an admin');
  assert.doesNotMatch(JSON.stringify(result), /passwordHash|tokenVersion|\$2[aby]\$/);
  const stored = await User.findById(id).select('+passwordHash');
  assert.match(stored.passwordHash, /^\$2[aby]\$12\$/);
  assert.equal(await stored.comparePassword(PASSWORD), true);
  assert.equal((await call('POST', '/auth/login', { body: { email: email.toUpperCase(), password: PASSWORD } })).status, 200);
});

test('duplicate email is refused, including by the database', async () => {
  const { email } = await signUp();
  const body = { name: 'Copy Cat', email: ` ${email.toUpperCase()} `.trim(), password: PASSWORD };
  assert.equal((await call('POST', '/auth/register', { body })).status, 409);
  await assert.rejects(User.create({ name: 'Copy', email, passwordHash: 'x' }), { code: 11000 });
});

test('weak passwords are refused', async () => {
  for (const password of ['Short1A', 'alllowercase1', 'ALLUPPERCASE1', 'NoNumbersHere', `Aa1${'x'.repeat(70)}`]) {
    assert.equal((await signUp({ password })).result.status, 422, password);
  }
});

test('sign-up refuses invalid names, emails and phone numbers, naming the field', async () => {
  const bad = [['name', ''], ['name', '12345'], ['name', '<b>Sara</b>'], ['email', 'not-an-email'], ['phone', 'abc'], ['phone', '123'], ['phone', '1'.repeat(16)]];
  for (const [field, value] of bad) {
    const { result } = await signUp({ [field]: value });
    assert.equal(result.status, 422, `${field}: ${value}`);
    assert.ok(result.errors.every((error) => error.field === field), `${field}: ${value}`);
  }
  for (const name of ["Zoë O'Neil-Khan", 'سارہ احمد']) assert.equal((await signUp({ name })).result.status, 201, name);
  assert.equal((await signUp({ phone: '' })).result.status, 201, 'phone stays optional in the API');
});

test('wrong password and unknown account get the same answer', async () => {
  const { email } = await signUp();
  const wrong = await call('POST', '/auth/login', { body: { email, password: 'WrongPass123' } });
  const unknown = await call('POST', '/auth/login', { body: { email: 'nobody@voyager-mail.dev', password: 'WrongPass123' } });
  assert.equal(wrong.status, 401);
  assert.deepEqual([unknown.status, unknown.message], [wrong.status, wrong.message]);
});

test('verification link works once and only its hash is stored', async () => {
  const { email, token, id } = await signUp();
  const message = await emailTo(email, 'Confirm');
  assert.equal(message.from, 'Voyager <travel.with.voyager.mail@gmail.com>');
  assert.match(message.text, /https:\/\/voyager\.test\/verify-email#token=/);
  const raw = tokenIn(message);
  const stored = await AuthToken.findOne({ user: id, type: 'verify_email' }).lean();
  assert.equal(stored.tokenHash, crypto.createHash('sha256').update(raw).digest('hex'));
  assert.ok(!JSON.stringify(stored).includes(raw));

  assert.equal((await call('GET', '/auth/me', { token })).data.user.emailVerified, false);
  const both = await Promise.all([1, 2].map(() => call('POST', '/auth/verify-email', { body: { token: raw } })));
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 400], 'two clicks at once: only one succeeds');
  assert.equal((await call('GET', '/auth/me', { token })).data.user.emailVerified, true);
  await emailTo(email, 'ready');
});

test('expired links are refused and old links stop working after a resend', async () => {
  const { email, id } = await signUp();
  const first = tokenIn(await emailTo(email, 'Confirm'));
  // Move the first email out of the one-minute resend cooldown.
  await AuthToken.collection.updateOne({ user: (await User.findById(id))._id }, { $set: { createdAt: new Date(0) } });
  await call('POST', '/auth/resend-verification', { body: { email } });
  const second = await waitFor(() => {
    const token = tokenIn(gmail.sent.findLast((m) => m.to === email));
    return token !== first && token;
  });
  assert.equal((await call('POST', '/auth/verify-email', { body: { token: first } })).status, 400);
  await AuthToken.collection.updateMany({}, { $set: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal((await call('POST', '/auth/verify-email', { body: { token: second } })).status, 400);
});

test('password reset is single-use, signs out old sessions and hides whether an account exists', async () => {
  const { email, token } = await signUp();
  const known = await call('POST', '/auth/forgot-password', { body: { email } });
  const unknown = await call('POST', '/auth/forgot-password', { body: { email: 'nobody@voyager-mail.dev' } });
  assert.deepEqual(known, unknown);
  const raw = tokenIn(await emailTo(email, 'Reset'));

  assert.equal((await call('POST', '/auth/verify-email', { body: { token: raw } })).status, 400, 'a reset link cannot verify');
  assert.equal((await call('POST', '/auth/reset-password', { body: { token: raw, password: 'weak' } })).status, 422);
  assert.equal((await call('POST', '/auth/reset-password', { body: { token: raw, password: 'BrandNew2026' } })).status, 200);
  assert.equal((await call('POST', '/auth/reset-password', { body: { token: raw, password: 'Another2026x' } })).status, 400);

  assert.equal((await call('GET', '/auth/me', { token })).status, 401, 'old session ended');
  assert.equal((await call('POST', '/auth/login', { body: { email, password: PASSWORD } })).status, 401);
  assert.equal((await call('POST', '/auth/login', { body: { email, password: 'BrandNew2026' } })).status, 200);
  assert.ok(!gmail.sent.some((m) => m.to === 'nobody@voyager-mail.dev'));
});

test('changing the password keeps this device signed in and ends the others', async () => {
  const { email, token } = await signUp();
  const other = (await call('POST', '/auth/login', { body: { email, password: PASSWORD } })).data.token;
  const wrong = await call('PUT', '/auth/password', { token, body: { currentPassword: 'nope', newPassword: 'BrandNew2026' } });
  assert.equal(wrong.status, 400, 'not 401, which would sign the person out');
  const changed = await call('PUT', '/auth/password', { token, body: { currentPassword: PASSWORD, newPassword: 'BrandNew2026' } });
  assert.equal((await call('GET', '/auth/me', { token: other })).status, 401);
  assert.equal((await call('GET', '/auth/me', { token: changed.data.token })).status, 200);
});

test('accounts and sessions from before this release keep working', async () => {
  const { email, id } = await signUp();
  const _id = (await User.findById(id))._id;
  await User.collection.updateOne({ _id }, { $unset: { emailVerified: 1, tokenVersion: 1 } });
  const oldToken = jwt.sign({ sub: id, role: 'user' }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const me = await call('GET', '/auth/me', { token: oldToken });
  assert.equal(me.status, 200);
  assert.equal(me.data.user.emailVerified, true);
  assert.equal((await call('POST', '/auth/login', { body: { email, password: PASSWORD } })).status, 200);
});

test('admin pages need an admin, and tokens in web addresses are ignored', async () => {
  const { token, id } = await signUp();
  assert.equal((await call('GET', '/admin/stats')).status, 401);
  assert.equal((await call('GET', '/admin/stats', { token })).status, 403);
  await call('PUT', '/auth/me', { token, body: { role: 'admin', emailVerified: true } });
  const unchanged = await User.findById(id);
  assert.deepEqual([unchanged.role, unchanged.emailVerified], ['user', false]);
  assert.equal((await call('GET', `/auth/me?token=${token}`)).status, 401);
  const forged = jwt.sign({ sub: id, role: 'admin' }, 'another-secret');
  assert.equal((await call('GET', '/auth/me', { token: forged })).status, 401);
  await User.updateOne({ _id: id }, { role: 'admin' });
  assert.equal((await call('GET', '/admin/stats', { token })).status, 200);
});

test('repeated attempts are rate limited', async () => {
  const statuses = [];
  for (let i = 0; i < 12; i += 1) {
    statuses.push((await call('POST', '/auth/forgot-password', { ip: '10.9.9.9', body: { email: 'nobody@voyager-mail.dev' } })).status);
  }
  assert.equal(statuses.filter((s) => s === 429).length, 2);
});
