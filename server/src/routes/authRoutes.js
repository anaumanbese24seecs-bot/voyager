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
  verifyEmail,
  resendVerification,
  forgotPassword,
  resetPassword,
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

// Each of these can trigger an email, so they are limited more tightly.
const emailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many email requests. Please try again in a few minutes.' },
});

const emailRule = () => body('email').isEmail().withMessage('Enter a valid email address.').normalizeEmail();
const tokenRule = () => body('token').isHexadecimal().isLength({ min: 64, max: 64 }).withMessage('This link is not valid.');
// bcrypt ignores everything after 72 bytes, so longer passwords are refused.
const newPasswordRule = (field) =>
  body(field)
    .isString()
    .isLength({ min: 10 })
    .withMessage('Password must be at least 10 characters.')
    .matches(/[a-z]/)
    .withMessage('Password must include a lower-case letter.')
    .matches(/[A-Z]/)
    .withMessage('Password must include an upper-case letter.')
    .matches(/[0-9]/)
    .withMessage('Password must include a number.')
    .custom((value) => Buffer.byteLength(String(value)) <= 72)
    .withMessage('Password must be 72 characters or fewer.');

// The website checks the same rules in client/src/utils/signup.js.
const nameRule = () =>
  body('name')
    .isString()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Enter your full name.')
    .bail()
    .custom((value) => (String(value).match(/\p{L}/gu) || []).length >= 2)
    .withMessage('Enter your full name, using at least 2 letters.')
    .bail()
    .custom((value) => /^[\p{L}\p{M}\d .'\u2019-]+$/u.test(String(value)))
    .withMessage('Use only letters, numbers, spaces, hyphens, dots and apostrophes.');
const phoneRule = () =>
  body('phone')
    .optional({ values: 'falsy' })
    .isString()
    .trim()
    .isLength({ max: 40 })
    .withMessage('Use 40 characters or fewer.')
    .custom((value) => /^\+?[\d\s().-]+$/.test(value) && /^\d{7,15}$/.test(String(value).replace(/\D/g, '')))
    .withMessage('Enter a phone number with 7 to 15 digits.');

router.post(
  '/register',
  authLimiter,
  [
    nameRule(),
    emailRule(),
    newPasswordRule('password'),
    phoneRule(),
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
  authLimiter,
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Enter your current password.'),
    newPasswordRule('newPassword'),
  ],
  validate,
  changePassword
);
router.post('/verify-email', authLimiter, [tokenRule()], validate, verifyEmail);
router.post('/resend-verification', emailLimiter, [emailRule()], validate, resendVerification);
router.post('/forgot-password', emailLimiter, [emailRule()], validate, forgotPassword);
router.post('/reset-password', authLimiter, [tokenRule(), newPasswordRule('password')], validate, resetPassword);
router.post('/logout', protect, logout);

export default router;
