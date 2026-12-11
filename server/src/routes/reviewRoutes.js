import { Router } from 'express';
import { body } from 'express-validator';
import {
  listReviews,
  myReviews,
  reviewEligibility,
  createReview,
  updateReview,
  deleteReview,
} from '../controllers/reviewController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/error.js';

const router = Router();

router.get('/', listReviews);
router.get('/mine', protect, myReviews);
router.get('/eligibility', protect, reviewEligibility);
router.post(
  '/',
  protect,
  [
    body('targetType').isIn(['Resort', 'SpaService', 'Activity', 'Destination', 'Place', 'Trip']),
    body('targetId').isMongoId().withMessage('Choose a valid item to review.'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5.'),
    body('body').trim().isLength({ min: 5, max: 3000 }).withMessage('Write a few words about your experience.'),
  ],
  validate,
  createReview
);
router.put('/:id', protect, updateReview);
router.delete('/:id', protect, deleteReview);

export default router;
