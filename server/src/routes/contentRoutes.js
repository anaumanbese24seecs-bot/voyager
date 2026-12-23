import { Router } from 'express';
import {
  listDestinations,
  getDestination,
} from '../controllers/destinationController.js';
import { listResorts, getResort, getResortAvailability } from '../controllers/resortController.js';
import {
  listExperiences,
  listSpas,
  listActivities,
  getSpa,
  getActivity,
  getSpaAvailability,
  getActivityAvailability,
} from '../controllers/experienceController.js';
import { listGuides, getGuide } from '../controllers/guideController.js';
import { listReviews } from '../controllers/reviewController.js';
import { getHomeContent, getPublicStats } from '../controllers/contentController.js';
import { createContactMessage } from '../controllers/contactController.js';
import { getWeather } from '../services/weatherService.js';
import { asyncHandler } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/response.js';
import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import { validate } from '../middleware/error.js';

const router = Router();

router.get('/home', getHomeContent);
router.get('/stats', getPublicStats);

router.get('/destinations', listDestinations);
router.get('/destinations/:idOrSlug', getDestination);

router.get('/resorts', listResorts);
router.get('/resorts/:id/availability', getResortAvailability);
router.get('/resorts/:idOrSlug', getResort);

router.get('/experiences', listExperiences);
router.get('/spa-services', listSpas);
router.get('/spa-services/:id/availability', getSpaAvailability);
router.get('/spa-services/:idOrSlug', getSpa);
router.get('/activities', listActivities);
router.get('/activities/:id/availability', getActivityAvailability);
router.get('/activities/:idOrSlug', getActivity);

router.get('/guides', listGuides);
router.get('/guides/:idOrSlug', getGuide);

router.get('/reviews', listReviews);

router.get(
  '/weather',
  asyncHandler(async (req, res) => {
    const weather = await getWeather(req.query.lat, req.query.lng);
    sendSuccess(res, weather, 'Weather loaded.');
  })
);

// Each message sends an acknowledgement email, so the form must not be usable for spam.
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many messages sent. Please try again later.' },
});

router.post(
  '/contact',
  contactLimiter,
  [
    body('name').trim().isLength({ min: 2, max: 100 }).withMessage('Full name is required.'),
    body('email').isEmail().withMessage('A valid email address is required.'),
    body('phone').trim().isLength({ min: 4, max: 40 }).withMessage('A phone / WhatsApp number is required.'),
    body('subject').trim().isLength({ min: 2, max: 180 }).withMessage('A subject is required.'),
    body('message').trim().isLength({ min: 5, max: 5000 }).withMessage('Please enter a message.'),
  ],
  validate,
  createContactMessage
);

export default router;
