// Starts the real API on a random port with a throwaway local database.
// Only Google's servers are replaced, so no real email can leave the machine.
import crypto from 'node:crypto';
import mongoose from 'mongoose';

const uri = `mongodb://127.0.0.1:27017/voyager_test_${process.pid}`;
export const CRON_SECRET = crypto.randomBytes(24).toString('hex');

Object.assign(process.env, {
  NODE_ENV: 'test',
  MONGODB_URI: uri,
  JWT_SECRET: crypto.randomBytes(32).toString('hex'),
  CLIENT_URL: 'https://voyager.test',
  EXTERNAL_APIS_ENABLED: 'false',
  SCHEDULER_ENABLED: 'false',
  WHATSAPP_ENABLED: 'false',
  VAPID_PUBLIC_KEY: '',
  VAPID_PRIVATE_KEY: '',
  GMAIL_CLIENT_ID: 'test-client',
  GMAIL_CLIENT_SECRET: 'test-secret',
  GMAIL_REFRESH_TOKEN: 'test-refresh',
  GMAIL_SENDER: 'travel.with.voyager.mail@gmail.com',
  REQUIRE_EMAIL_VERIFICATION: 'true',
  CRON_SECRET,
});

export const gmail = { sent: [], respond: null };
const realFetch = globalThis.fetch;

const parseMime = (raw) => {
  const mime = Buffer.from(raw, 'base64url').toString('utf8');
  const part = (type) => {
    const match = mime.match(new RegExp(`Content-Type: ${type}[^]*?\\r\\n\\r\\n([^]*?)\\r\\n--`));
    return Buffer.from(match[1], 'base64').toString('utf8');
  };
  const subject = mime
    .match(/^Subject: ([^]*?)\r\n(?! )/m)[1]
    .split(/\r\n /)
    .map((word) => Buffer.from(word.match(/=\?UTF-8\?B\?(.*)\?=/)[1], 'base64').toString('utf8'))
    .join('');
  return { from: mime.match(/^From: (.*)\r/m)[1], to: mime.match(/^To: (.*)\r/m)[1], subject, text: part('text/plain'), html: part('text/html') };
};

globalThis.fetch = async (url, options) => {
  const host = new URL(String(url)).hostname;
  if (host === '127.0.0.1') return realFetch(url, options);
  if (host === 'oauth2.googleapis.com') return Response.json({ access_token: 'test-access', expires_in: 3600 });
  if (host === 'gmail.googleapis.com') {
    const failure = gmail.respond?.();
    if (failure instanceof Error) throw failure;
    if (failure) return failure;
    const message = parseMime(JSON.parse(options.body).raw);
    gmail.sent.push(message);
    return Response.json({ id: `mock-${gmail.sent.length}` });
  }
  throw new Error(`Unexpected network call to ${host}`);
};

let server;
let base;
let caller = 1;

export const start = async () => {
  const { env } = await import('../src/config/env.js');
  if (env.mongoUri !== uri) throw new Error('Tests must only use the throwaway database.');
  env.gmail.retryBaseMs = 1;
  const { default: app } = await import('../src/app.js');
  await mongoose.connect(uri);
  await Promise.all(Object.values(mongoose.models).map((Model) => Model.init()));
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  base = `http://127.0.0.1:${server.address().port}/api`;
};

export const stop = async () => {
  await new Promise((resolve) => {
    server.close(resolve);
    server.closeAllConnections();
  });
  if (mongoose.connection.name !== `voyager_test_${process.pid}`) throw new Error('Refusing to drop this database.');
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
};

// A new address per call keeps rate limits out of the way; pass ip to test them.
export const call = async (method, path, { token, body, headers, ip } = {}) => {
  caller += 1;
  const response = await realFetch(`${base}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Forwarded-For': ip || `10.1.${Math.floor(caller / 250)}.${caller % 250}`,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, ...(await response.json().catch(() => ({}))) };
};

export const waitFor = async (check, label = 'condition') => {
  for (let i = 0; i < 300; i += 1) {
    const value = await check();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error(`Timed out waiting for ${label}`);
};

export const emailTo = (to, subject) =>
  waitFor(() => gmail.sent.findLast((m) => m.to === to && m.subject.includes(subject)), `"${subject}" email`);

export const tokenIn = (message) => message.text.match(/#token=([a-f0-9]{64})/)[1];

let people = 0;
export const PASSWORD = 'Traveller2026';
export const signUp = async (extra = {}) => {
  people += 1;
  const email = `person${people}@voyager-mail.dev`;
  const result = await call('POST', '/auth/register', {
    body: { name: `Person ${people}`, email, password: PASSWORD, phone: '+92 300 0000000', ...extra },
  });
  return { email, result, token: result.data?.token, id: result.data?.user?._id };
};
