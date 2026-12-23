import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { CONTACT } from './contact.js';

// server/.env first, then the project-level .env. Real environment variables always win.
dotenv.config({
  path: ['../../.env', '../../../.env'].map((file) => fileURLToPath(new URL(file, import.meta.url))),
});

const DEV_JWT_SECRET = 'voyager-development-secret-do-not-use-in-production';

const asBool = (value, fallback = false) => {
  if (value === undefined || value === '') return fallback;
  return value === 'true' || value === '1';
};

export const env = {
  port: Number(process.env.PORT || 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/voyager',
  jwtSecret: process.env.JWT_SECRET || DEV_JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: (process.env.CLIENT_URL || 'http://localhost:5173').replace(/\/+$/, ''),
  requireEmailVerification: asBool(process.env.REQUIRE_EMAIL_VERIFICATION, false),
  cronSecret: process.env.CRON_SECRET || '',
  gmail: {
    clientId: process.env.GMAIL_CLIENT_ID || '',
    clientSecret: process.env.GMAIL_CLIENT_SECRET || '',
    refreshToken: process.env.GMAIL_REFRESH_TOKEN || '',
    sender: process.env.GMAIL_SENDER || CONTACT.email,
    retryBaseMs: 1000,
  },
  externalApisEnabled: asBool(process.env.EXTERNAL_APIS_ENABLED, true),
  overpassUrl: process.env.OVERPASS_URL || 'https://overpass-api.de/api/interpreter',
  nominatimUrl: process.env.NOMINATIM_URL || 'https://nominatim.openstreetmap.org',
  osrmUrl: process.env.OSRM_URL || 'https://router.project-osrm.org',
  openMeteoUrl: process.env.OPEN_METEO_URL || 'https://api.open-meteo.com/v1/forecast',
  tomtomApiKey: process.env.TOMTOM_API_KEY || '',
  scheduler: {
    enabled: asBool(process.env.SCHEDULER_ENABLED, true),
    intervalMs: Math.max(15000, Number(process.env.SCHEDULER_INTERVAL_MS || 60000)),
  },
  vapid: {
    publicKey: process.env.VAPID_PUBLIC_KEY || '',
    privateKey: process.env.VAPID_PRIVATE_KEY || '',
    subject: process.env.VAPID_SUBJECT || `mailto:${CONTACT.email}`,
  },
  whatsapp: {
    enabled: asBool(process.env.WHATSAPP_ENABLED, false),
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
    templateName: process.env.WHATSAPP_TEMPLATE_NAME || 'voyager_trip_reminder',
    templateLanguage: process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en_US',
  },
};

const localClient = /^https?:\/\/(localhost|127\.0\.0\.1)/.test(env.clientUrl);

// Emails stay off in production while links would point at localhost.
export const emailConfigured = () =>
  Boolean(env.gmail.clientId && env.gmail.clientSecret && env.gmail.refreshToken) &&
  !(env.nodeEnv === 'production' && localClient);

// Never lock people out of booking when they have no way to receive the link.
export const verificationEnforced = () => env.requireEmailVerification && emailConfigured();

// Called when the server starts, so a misconfigured production deploy fails loudly.
export const assertProductionConfig = () => {
  if (env.nodeEnv !== 'production') return;
  if (!process.env.JWT_SECRET || env.jwtSecret === DEV_JWT_SECRET) {
    throw new Error('JWT_SECRET must be set in production.');
  }
  /* eslint-disable no-console */
  if (env.jwtSecret.length < 32) console.warn('JWT_SECRET is short. Use at least 32 random characters.');
  if (localClient) console.warn('CLIENT_URL points at localhost, so emails are switched off.');
  if (env.requireEmailVerification && !emailConfigured()) {
    console.warn('REQUIRE_EMAIL_VERIFICATION is on but email is not configured, so it is not enforced.');
  }
  /* eslint-enable no-console */
};
