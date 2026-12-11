import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { sendPushToUser } from './pushService.js';
import { sendWhatsAppTemplate } from './whatsappService.js';

const MAX_ATTEMPTS = 3;

const applyResult = (channel, result) => {
  channel.attempts = (channel.attempts || 0) + 1;
  channel.lastAttemptAt = new Date();
  if (result.sent > 0 || result.sent === true) {
    channel.status = 'sent';
    channel.sentAt = new Date();
    channel.detail = result.detail || 'Delivered.';
    return;
  }
  if (result.skipped) {
    channel.status = 'skipped';
    channel.detail = result.detail || 'Channel skipped.';
    return;
  }
  if (channel.attempts >= MAX_ATTEMPTS) {
    channel.status = 'failed';
    channel.detail = `${result.detail || 'Delivery failed.'} Gave up after ${MAX_ATTEMPTS} attempts.`;
    return;
  }
  channel.status = 'pending';
  channel.detail = `${result.detail || 'Delivery failed.'} Will retry (attempt ${channel.attempts} of ${MAX_ATTEMPTS}).`;
};

export const processDueNotifications = async ({ userId = null, now = new Date() } = {}) => {
  const filter = {
    scheduledFor: { $lte: now },
    $or: [
      { channels: { $elemMatch: { channel: 'browserPush', status: 'pending' } } },
      { channels: { $elemMatch: { channel: 'whatsapp', status: 'pending' } } },
      { channels: { $elemMatch: { channel: 'email', status: 'pending' } } },
    ],
  };
  if (userId) filter.user = userId;

  const notifications = await Notification.find(filter).sort({ scheduledFor: 1 }).limit(100);
  let processed = 0;
  let delivered = 0;
  let failed = 0;

  for (const notification of notifications) {
    const user = await User.findById(notification.user);
    if (!user) {
      notification.channels.forEach((channel) => {
        if (channel.status === 'pending') {
          channel.status = 'failed';
          channel.detail = 'The account no longer exists.';
        }
      });
      await notification.save();
      continue;
    }

    let changed = false;
    for (const channel of notification.channels) {
      if (channel.status !== 'pending') continue;
      changed = true;

      if (channel.channel === 'browserPush') {
        const result = await sendPushToUser(user._id, {
          title: notification.title,
          body: notification.body,
          url: notification.relatedTrip
            ? `/trips/${notification.relatedTrip}`
            : '/notifications',
          tag: notification.dedupeKey,
          notificationId: String(notification._id),
        });
        applyResult(channel, result);
        if (channel.status === 'sent') delivered += 1;
        else if (channel.status === 'failed') failed += 1;
      } else if (channel.channel === 'whatsapp') {
        const result = await sendWhatsAppTemplate({
          to: user.whatsappNumber || user.phone,
          parameters: [user.name?.split(' ')[0] || 'Traveller', notification.title, notification.body.slice(0, 500)],
        });
        applyResult(channel, {
          sent: result.sent,
          skipped: result.skipped,
          detail: result.detail,
        });
        if (channel.status === 'sent') delivered += 1;
        else if (channel.status === 'failed') failed += 1;
      } else if (channel.channel === 'email') {
        channel.status = 'skipped';
        channel.detail =
          'Email delivery is not configured in this deployment. In-app delivery and the .ics download are the working fallbacks.';
      }
    }

    if (changed) {
      notification.markModified('channels');
      await notification.save();
      processed += 1;
    }
  }

  return { processed, delivered, failed };
};

let timer = null;
let running = false;

const tick = async () => {
  if (running) return;
  running = true;
  try {
    const result = await processDueNotifications();
    if (result.processed) {
      // eslint-disable-next-line no-console
      console.log(
        `[reminders] processed ${result.processed} notification(s): ${result.delivered} delivered, ${result.failed} failed`
      );
    }
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('[reminders] scheduler error:', error.message);
  } finally {
    running = false;
  }
};

export const startReminderScheduler = () => {
  if (!env.scheduler.enabled || timer) return null;
  timer = setInterval(tick, env.scheduler.intervalMs);
  timer.unref?.();
  // Run shortly after boot so overdue reminders are not stranded until the
  // first interval elapses.
  const bootTimer = setTimeout(tick, 5000);
  bootTimer.unref?.();
  // eslint-disable-next-line no-console
  console.log(`Reminder scheduler started (every ${Math.round(env.scheduler.intervalMs / 1000)}s).`);
  return timer;
};

export const stopReminderScheduler = () => {
  if (timer) clearInterval(timer);
  timer = null;
};
