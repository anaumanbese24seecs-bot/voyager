import { Router } from 'express';
import { body } from 'express-validator';
import {
  createBooking,
  listBookings,
  getBooking,
  cancelBooking,
  externalProviders,
} from '../controllers/bookingController.js';
import { protect, requireVerifiedEmail } from '../middleware/auth.js';
import { validate } from '../middleware/error.js';

const router = Router();
router.use(protect);

router.get('/external-providers', externalProviders);

router.post(
  '/',
  requireVerifiedEmail,
  [
    body('type').isIn(['spa', 'activity', 'resort', 'external']).withMessage('Choose a booking type.'),
    body('date').isISO8601().withMessage('Choose a valid booking date.'),
    body('totalCost').optional().isFloat({ min: 0 }),
    body('guests').optional().isInt({ min: 1, max: 20 }),
  ],
  validate,
  createBooking
);
router.get('/', listBookings);
router.get('/:id', getBooking);
router.patch('/:id/cancel', cancelBooking);

export default router;
