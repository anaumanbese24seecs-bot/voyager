import Notification from '../models/Notification.js';
import Booking from '../models/Booking.js';
import Trip from '../models/Trip.js';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { sendPushToUser } from './pushService.js';
import { isUndeliverable, processPendingEmails, queueEmail } from './emailService.js';
import { syncUserNotifications } from './notificationService.js';
import { sendWhatsAppTemplate } from './whatsappService.js';

const MAX_ATTEMPTS = 3;
// If the server was asleep for longer than this, the reminder is too old to email.
const EMAIL_EXPIRY_MS = 6 * 3600000;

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
    if (!user?.isActive) {
      notification.channels.forEach((channel) => {
        if (channel.status === 'pending') {
          channel.status = 'failed';
          channel.detail = 'The account no longer exists or is deactivated.';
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
        if (now - notification.scheduledFor > EMAIL_EXPIRY_MS || user.travelPreferences?.alertChannels?.email === false) {
          channel.status = 'skipped';
          channel.detail = 'Not emailed: the reminder was out of date or reminder emails are turned off.';
          continue;
        }
        const message = await queueEmail({
          dedupeKey: `notification:${notification._id}`,
          user: user._id,
          to: user.email,
          template: 'tripReminder',
          data: {
            name: user.name,
            title: notification.title,
            body: notification.body,
            tripId: notification.relatedTrip ? String(notification.relatedTrip) : '',
          },
          wait: true,
        });
        channel.attempts = message.attempts || 0;
        channel.lastAttemptAt = new Date();
        channel.detail = message.detail || '';
        // "sending" means another worker has it; check again next time.
        channel.status = message.status === 'sending' ? 'pending' : message.status;
        if (channel.status === 'sent') {
          channel.sentAt = message.sentAt;
          delivered += 1;
        } else if (channel.status === 'failed') failed += 1;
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

let jobRunning = false;

// Run by an external schedule, because Render's free plan puts the server to sleep.
// It creates upcoming reminders for everyone, then sends whatever is due.
export const runReminderJob = async () => {
  if (jobRunning) return { alreadyRunning: true };
  jobRunning = true;
  const result = { users: 0, userErrors: 0 };
  try {
    const today = new Date(Date.now() - 86400000);
    const horizon = new Date(Date.now() + 30 * 86400000);
    const [bookers, travellers] = await Promise.all([
      Booking.distinct('user', { status: { $in: ['pending', 'confirmed'] }, date: { $gte: today, $lte: horizon } }),
      Trip.distinct('user', { status: { $nin: ['cancelled', 'completed'] }, endDate: { $gte: today }, startDate: { $lte: horizon } }),
    ]);
    const users = User.find({ _id: { $in: [...bookers, ...travellers] }, isActive: true }).cursor();
    for await (const user of users) {
      if (isUndeliverable(user.email)) continue;
      try {
        await syncUserNotifications(user);
        result.users += 1;
      } catch (error) {
        result.userErrors += 1;
        // eslint-disable-next-line no-console
        console.error('[reminders] could not prepare reminders for one user:', error.message);
      }
    }
    result.notifications = await processDueNotifications();
    result.emails = await processPendingEmails();
    return result;
  } finally {
    jobRunning = false;
  }
};

let timer = null;
let running = false;

const tick = async () => {
  if (running) return;
  running = true;
  try {
    const result = await processDueNotifications();
    await processPendingEmails();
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
