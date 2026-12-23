import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

const name = `voyager_test_seed_${process.pid}`;
const uri = `mongodb://127.0.0.1:27017/${name}`;
const cwd = fileURLToPath(new URL('..', import.meta.url));
const run = (file, args = [], env = {}) =>
  new Promise((resolve) => {
    execFile(process.execPath, [file, ...args], {
      cwd,
      env: { ...process.env, MONGODB_URI: uri, DEMO_USER_PASSWORD: 'DemoTravel2026', DEMO_ADMIN_PASSWORD: 'DemoAdmin2026x', ...env },
    }, (error, stdout, stderr) => resolve({ code: error ? error.code || 1 : 0, output: stdout + stderr }));
  });
const counts = async () => {
  const collections = await mongoose.connection.db.listCollections().toArray();
  const rows = await Promise.all(collections.map(async (c) => [c.name, await mongoose.connection.db.collection(c.name).countDocuments()]));
  return Object.fromEntries(rows.filter(([, n]) => n).sort());
};

before(() => mongoose.connect(uri));
after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test('demo seed: dry run writes nothing, then adds once, keeps real data and never duplicates', async () => {
  const users = mongoose.connection.db.collection('users');
  await users.insertOne({ name: 'Real Person', email: 'real@voyager-mail.dev', role: 'user', passwordHash: 'keep' });
  const before = await users.findOne({ email: 'real@voyager-mail.dev' });

  assert.equal((await run('src/seed/seedDemo.js')).code, 0);
  assert.deepEqual(await counts(), { users: 1 });
  assert.notEqual((await run('src/seed/seedDemo.js', ['--confirm=wrong'])).code, 0);
  assert.notEqual((await run('src/seed/seedDemo.js', [`--confirm=${name}`], { DEMO_ADMIN_PASSWORD: 'weak' })).code, 0);
  assert.deepEqual(await counts(), { users: 1 });

  const written = await run('src/seed/seedDemo.js', [`--confirm=${name}`]);
  assert.equal(written.code, 0, written.output);
  assert.doesNotMatch(written.output, /DemoTravel2026|DemoAdmin2026x/);
  const first = await counts();
  assert.deepEqual(
    [first.users, first.activities, first.bookings, first.reviews, first.emailmessages],
    [12, 17, 22, 18, undefined]
  );
  assert.equal((await run('src/seed/seedDemo.js', [`--confirm=${name}`])).code, 0);
  assert.deepEqual(await counts(), first);
  assert.deepEqual(await users.findOne({ email: 'real@voyager-mail.dev' }), before);

  const demo = await users.findOne({ email: 'ayesha@demo.voyager.example' });
  assert.ok(await bcrypt.compare('DemoTravel2026', demo.passwordHash));
  const demoUsers = await users.find({ _id: { $ne: before._id } }).toArray();
  assert.ok(demoUsers.every((u) => u.email.endsWith('@demo.voyager.example')));
  const tour = await mongoose.connection.db.collection('activities').findOne({ slug: 'demo-kunhar-river-day' });
  assert.deepEqual([tour.ratingAverage, tour.ratingCount], [3.5, 2]);
});

test('marking existing users as verified changes nothing else', async () => {
  const users = mongoose.connection.db.collection('users');
  const old = await users.findOne({ email: 'real@voyager-mail.dev' });
  assert.match((await run('scripts/verify-existing-users.mjs')).output, /Dry run: 1 existing/);
  assert.equal((await users.findOne({ _id: old._id })).emailVerified, undefined);
  await run('scripts/verify-existing-users.mjs', [`--confirm=${name}`]);
  const { emailVerified, updatedAt, ...rest } = await users.findOne({ _id: old._id });
  assert.equal(emailVerified, true);
  assert.deepEqual(rest, old);
});

test('admin seed: dry run writes nothing, then adds working admins once', async () => {
  const users = mongoose.connection.db.collection('users');
  const file = join(tmpdir(), `${name}-admins.json`);
  await writeFile(file, JSON.stringify([
    { name: 'Test Admin', email: 'one@admins.voyager.example', password: 'AdminTravel2026' },
    { name: 'Changed Name', email: 'existing@voyager-mail.dev', password: 'AdminTravel2026' },
  ]));
  try {
    const seed = (args) => run('src/seed/seedAdmins.js', args, { ADMIN_ACCOUNTS_FILE: file });
    await users.insertOne({ name: 'Existing Person', email: 'existing@voyager-mail.dev', role: 'user', passwordHash: 'keep' });
    const existing = await users.findOne({ email: 'existing@voyager-mail.dev' });
    const total = await users.countDocuments();
    assert.equal((await seed([])).code, 0);
    assert.equal(await users.countDocuments(), total);
    const written = await seed([`--confirm=${name}`]);
    assert.equal(written.code, 0, written.output);
    assert.doesNotMatch(written.output, /AdminTravel2026/);
    assert.equal((await seed([`--confirm=${name}`])).code, 0);
    assert.equal(await users.countDocuments(), total + 1);
    const admin = await users.findOne({ email: 'one@admins.voyager.example' });
    assert.deepEqual([admin.role, admin.emailVerified], ['admin', true]);
    assert.ok(await bcrypt.compare('AdminTravel2026', admin.passwordHash));
    assert.deepEqual(await users.findOne({ email: 'existing@voyager-mail.dev' }), existing);
  } finally {
    await rm(file, { force: true });
  }
});

test('the wiping seed refuses any database that is not local', async () => {
  const result = await run('src/seed/seed.js', [], { MONGODB_URI: 'mongodb+srv://u:p@cluster.voyager.test/voyager' });
  assert.notEqual(result.code, 0);
  assert.match(result.output, /only runs on a local database/);
});

test('production refuses to start with a missing or public JWT secret, and keeps email off for localhost links', async () => {
  const check = (env) =>
    run('--input-type=module', ['-e', "const m = await import('./src/config/env.js'); console.log('email', m.emailConfigured()); m.assertProductionConfig(); console.log('ok')"], {
      NODE_ENV: 'production', GMAIL_CLIENT_ID: 'a', GMAIL_CLIENT_SECRET: 'b', GMAIL_REFRESH_TOKEN: 'c', ...env,
    });
  assert.match((await check({ JWT_SECRET: '' })).output, /JWT_SECRET must be set/);
  assert.match((await check({ JWT_SECRET: 'voyager-development-secret-do-not-use-in-production' })).output, /JWT_SECRET must be set/);
  const good = await check({ JWT_SECRET: 'x'.repeat(40), CLIENT_URL: 'https://voyager.test/' });
  assert.match(good.output, /email true[^]*ok/);
  assert.match((await check({ JWT_SECRET: 'x'.repeat(40), CLIENT_URL: 'http://localhost:5173' })).output, /email false/);
});
