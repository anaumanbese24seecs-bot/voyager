import crypto from 'node:crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';
import { runReminderJob } from '../services/notificationScheduler.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';

const router = Router();
const digest = (value) => crypto.createHash('sha256').update(String(value)).digest();

// Called by the scheduled GitHub Actions workflow, never by the website.
router.post(
  '/reminders/run',
  rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false }),
  asyncHandler(async (req, res) => {
    const provided = req.get('x-cron-secret') || '';
    // Behaves like a missing route unless the secret is configured and correct.
    if (env.cronSecret.length < 24 || !crypto.timingSafeEqual(digest(provided), digest(env.cronSecret))) {
      throw new ApiError(404, 'Route not found.');
    }
    sendSuccess(res, await runReminderJob(), 'Reminder job finished.');
  })
);

export default router;
