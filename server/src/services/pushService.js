import webpush from 'web-push';
import { env } from '../config/env.js';
import PushSubscription from '../models/PushSubscription.js';

let configured = false;

const ensureConfigured = () => {
  if (configured) return true;
  if (!env.vapid.publicKey || !env.vapid.privateKey) return false;
  webpush.setVapidDetails(env.vapid.subject, env.vapid.publicKey, env.vapid.privateKey);
  configured = true;
  return true;
};

export const pushConfigured = () => ensureConfigured();

export const getPublicKey = () => env.vapid.publicKey || '';

/**
 * Send a browser push to every subscription saved for a user.
 * Expired endpoints (404/410) are removed so the subscription list stays clean.
 */
export const sendPushToUser = async (userId, payload) => {
  if (!ensureConfigured()) {
    return { sent: 0, failed: 0, skipped: true, detail: 'VAPID keys are not configured.' };
  }
  const subscriptions = await PushSubscription.find({ user: userId });
  if (!subscriptions.length) {
    return {
      sent: 0,
      failed: 0,
      skipped: true,
      detail: 'No browser push subscription is saved for this account yet.',
    };
  }

  const body = JSON.stringify(payload);
  let sent = 0;
  let failed = 0;
  const errors = [];

  for (const subscription of subscriptions) {
    try {
      await webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: subscription.keys,
        },
        body,
        { TTL: 60 * 60 * 12 }
      );
      sent += 1;
      subscription.lastUsedAt = new Date();
      await subscription.save();
    } catch (error) {
      failed += 1;
      errors.push(error.message);
      if ([404, 410].includes(error.statusCode)) {
        await subscription.deleteOne();
      }
    }
  }

  return {
    sent,
    failed,
    skipped: false,
    detail: sent
      ? `Browser push accepted by ${sent} subscription${sent === 1 ? '' : 's'}.${
          failed ? ` ${failed} failed.` : ''
        }`
      : `Browser push failed for every subscription.${errors.length ? ` ${errors[0]}` : ''}`,
  };
};
