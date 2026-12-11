import { Router } from 'express';
import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import {
  register,
  login,
  getMe,
  updateMe,
  changePassword,
  logout,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/error.js';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again later.' },
});

router.post(
  '/register',
  authLimiter,
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Enter your full name.'),
    body('email').isEmail().withMessage('Enter a valid email address.').normalizeEmail(),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters.')
      .matches(/[A-Za-z]/)
      .withMessage('Password must include a letter.')
      .matches(/[0-9]/)
      .withMessage('Password must include a number.'),
    body('phone').optional().isLength({ max: 40 }),
  ],
  validate,
  register
);

router.post(
  '/login',
  authLimiter,
  [
    body('email').isEmail().withMessage('Enter a valid email address.').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validate,
  login
);

router.get('/me', protect, getMe);
router.put(
  '/me',
  protect,
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Enter your full name.'),
    body('phone').optional().isLength({ max: 40 }),
    body('whatsappNumber').optional().isLength({ max: 40 }),
    body('bio').optional().isLength({ max: 500 }),
    body('budgetPreference.min').optional().isFloat({ min: 0 }).withMessage('Minimum budget must be zero or more.'),
    body('budgetPreference.max').optional().isFloat({ min: 0 }).withMessage('Maximum budget must be zero or more.'),
    body('budgetPreference.currency').optional().isLength({ min: 3, max: 8 }),
  ],
  validate,
  updateMe
);
router.put(
  '/password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Enter your current password.'),
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('New password must be at least 8 characters.')
      .matches(/[A-Za-z]/)
      .withMessage('Password must include a letter.')
      .matches(/[0-9]/)
      .withMessage('Password must include a number.'),
  ],
  validate,
  changePassword
);
router.post('/logout', protect, logout);

export default router;
