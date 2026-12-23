import { env, emailConfigured } from '../config/env.js';
import EmailMessage from '../models/EmailMessage.js';
import { EmailError, sendViaGmail } from './gmailClient.js';
import { renderEmail } from './emailTemplates.js';

const MAX_ATTEMPTS = 4;
const RETRY_DELAY_MS = [60e3, 5 * 60e3, 30 * 60e3];
const STALE_LOCK_MS = 10 * 60e3;

// Reserved names can never receive mail. Demo accounts use them, so they are never emailed.
const RESERVED = /(^|[@.])(example|test|invalid|localhost)$|[@.]example\.(com|net|org)$/i;
export const isUndeliverable = (address) => RESERVED.test(String(address || '').trim());

const skipReason = (to) => {
  if (isUndeliverable(to)) return 'Demo addresses are never emailed.';
  if (!emailConfigured()) return 'Email sending is not configured.';
  return '';
};

const logFailure = (template, error) => {
  // eslint-disable-next-line no-console
  console.error(`[email] ${template} was not sent: ${error.message}`);
};

const background = (promise) => {
  promise.catch((error) => logFailure('background task', error));
};

const deliver = async (id) => {
  const now = new Date();
  // Claiming the row first means two workers can never send the same email.
  const message = await EmailMessage.findOneAndUpdate(
    { _id: id, status: 'pending', nextAttemptAt: { $lte: now } },
    { $set: { status: 'sending', lockedAt: now }, $inc: { attempts: 1 } },
    { returnDocument: 'after' }
  );
  if (!message) return EmailMessage.findById(id);

  let update;
  try {
    const providerId = await sendViaGmail({ to: message.to, ...renderEmail(message.template, message.data) });
    update = { status: 'sent', sentAt: new Date(), providerId, detail: 'Accepted by Gmail.' };
  } catch (error) {
    logFailure(message.template, error);
    const retry = error instanceof EmailError && error.retryable && message.attempts < MAX_ATTEMPTS;
    update = {
      status: retry ? 'pending' : 'failed',
      nextAttemptAt: new Date(Date.now() + (RETRY_DELAY_MS[message.attempts - 1] || 0)),
      detail: String(error.message).slice(0, 500),
    };
  }
  return EmailMessage.findByIdAndUpdate(id, { $set: update }, { returnDocument: 'after' });
};

// Saves an email once per dedupeKey, then sends it. Never throws, so an email problem
// cannot break the booking or request that triggered it.
export const queueEmail = async ({ dedupeKey, user, to, template, data = {}, wait = false }) => {
  try {
    const reason = skipReason(to);
    try {
      await EmailMessage.updateOne(
        { dedupeKey },
        { $setOnInsert: { dedupeKey, user, to, template, data, status: reason ? 'skipped' : 'pending', detail: reason } },
        { upsert: true }
      );
    } catch (error) {
      if (error.code !== 11000) throw error;
    }
    const message = await EmailMessage.findOne({ dedupeKey });
    if (message.status !== 'pending') return message;
    if (wait) return await deliver(message._id);
    background(deliver(message._id));
    return message;
  } catch (error) {
    logFailure(template, error);
    return { status: 'failed', detail: 'The email could not be queued.' };
  }
};

// For emails that contain a secret link: sent straight away and never stored.
export const sendSecretEmail = async ({ to, template, data }) => {
  const reason = skipReason(to);
  if (reason) return { status: 'skipped', detail: reason };
  for (let attempt = 1; ; attempt += 1) {
    try {
      const providerId = await sendViaGmail({ to, ...renderEmail(template, data) });
      return { status: 'sent', providerId };
    } catch (error) {
      if (!error.retryable || attempt >= 3) {
        logFailure(template, error);
        return { status: 'failed', detail: error.message };
      }
      await new Promise((resolve) => setTimeout(resolve, attempt * env.gmail.retryBaseMs));
    }
  }
};

export const processPendingEmails = async () => {
  // A row stuck in "sending" means the server stopped mid-send. It may have gone out,
  // so it is marked failed instead of risking a duplicate.
  await EmailMessage.updateMany(
    { status: 'sending', lockedAt: { $lt: new Date(Date.now() - STALE_LOCK_MS) } },
    { $set: { status: 'failed', detail: 'The server stopped while sending; delivery could not be confirmed.' } }
  );
  if (!emailConfigured()) return { sent: 0, failed: 0 };
  const due = await EmailMessage.find({ status: 'pending', nextAttemptAt: { $lte: new Date() } })
    .sort({ nextAttemptAt: 1 })
    .limit(50)
    .select('_id');
  const result = { sent: 0, failed: 0 };
  for (const { _id } of due) {
    const message = await deliver(_id);
    if (message?.status === 'sent') result.sent += 1;
    if (message?.status === 'failed') result.failed += 1;
  }
  return result;
};
