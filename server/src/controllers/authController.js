import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { emailConfigured, verificationEnforced } from '../config/env.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { signToken } from '../middleware/auth.js';
import { sendSuccess } from '../utils/response.js';
import { consumeAuthToken, issueAuthToken, revokeAuthTokens } from '../services/authTokenService.js';
import { queueEmail, sendSecretEmail } from '../services/emailService.js';

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

const publicUser = (user) => ({
  ...user.toSafeJSON(),
  // Tells the website whether to show the "confirm your email" reminder.
  verificationPending: !user.isEmailVerified() && emailConfigured(),
  verificationRequired: !user.isEmailVerified() && verificationEnforced(),
});

const authPayload = (user, token) => ({ token, user: publicUser(user) });

// Compared against when no account matches, so both cases take about the same time.
const DUMMY_HASH = bcrypt.hashSync('voyager-no-such-account', 12);

const sendVerification = async (user, options) => {
  const token = await issueAuthToken(user._id, 'verify_email', options);
  if (!token) return { status: 'skipped' };
  return sendSecretEmail({ to: user.email, template: 'verifyEmail', data: { name: user.name, token } });
};

// Runs after the response, so timing does not reveal whether an account exists.
const afterResponse = (task) => {
  setImmediate(() => {
    task().catch((error) => {
      // eslint-disable-next-line no-console
      console.error('[auth] background task failed:', error.message);
    });
  });
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone = '' } = req.body;
  const normalized = normalizeEmail(email);
  const existing = await User.findOne({ email: normalized });
  if (existing) throw new ApiError(409, 'An account with this email already exists.');

  const user = new User({ name, email: normalized, phone, whatsappNumber: phone });
  user.role = 'user';
  user.emailVerified = false;
  await user.setPassword(password);
  await user.save();

  const token = signToken(user);
  if (emailConfigured()) afterResponse(() => sendVerification(user));
  sendSuccess(res, authPayload(user, token), 'Welcome to Voyager. Your account is ready.', 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: normalizeEmail(email) }).select('+passwordHash');
  const matches = await bcrypt.compare(String(password), user?.passwordHash || DUMMY_HASH);
  if (!user || !matches) throw new ApiError(401, 'Invalid email or password.');
  if (!user.isActive) throw new ApiError(403, 'This account has been deactivated. Please contact support.');
  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });
  const token = signToken(user);
  sendSuccess(res, authPayload(user, token), `Welcome back, ${user.name.split(' ')[0]}.`);
});

export const getMe = asyncHandler(async (req, res) => {
  sendSuccess(res, { user: publicUser(req.user) }, 'Profile loaded.');
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = req.user;
  const allowed = ['name', 'phone', 'whatsappNumber', 'bio', 'avatar'];
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) user[field] = req.body[field];
  });

  if (req.body.travelPreferences) {
    const current = user.travelPreferences?.toObject
      ? user.travelPreferences.toObject()
      : user.travelPreferences || {};
    const incoming = req.body.travelPreferences;
    user.travelPreferences = {
      ...current,
      ...incoming,
      interests: incoming.interests !== undefined ? incoming.interests : current.interests,
      dietary: incoming.dietary !== undefined ? incoming.dietary : current.dietary,
      wellnessGoals:
        incoming.wellnessGoals !== undefined ? incoming.wellnessGoals : current.wellnessGoals,
      alertChannels: {
        ...(current.alertChannels || {}),
        ...(incoming.alertChannels || {}),
      },
    };
  }

  if (req.body.notificationPreferences) {
    const current = user.notificationPreferences?.toObject
      ? user.notificationPreferences.toObject()
      : user.notificationPreferences || {};
    user.notificationPreferences = { ...current, ...req.body.notificationPreferences };
  }

  if (req.body.budgetPreference) {
    const current = user.budgetPreference?.toObject
      ? user.budgetPreference.toObject()
      : user.budgetPreference || {};
    const incoming = req.body.budgetPreference;
    const min = incoming.min !== undefined ? Number(incoming.min) : Number(current.min || 0);
    const max = incoming.max !== undefined ? Number(incoming.max) : Number(current.max || 0);
    if (!Number.isFinite(min) || !Number.isFinite(max) || min < 0 || max < 0) {
      throw new ApiError(422, 'Budget values must be zero or more.');
    }
    if (max > 0 && max < min) {
      throw new ApiError(422, 'The maximum budget must be greater than or equal to the minimum.');
    }
    user.budgetPreference = {
      min,
      max,
      currency: incoming.currency || current.currency || 'PKR',
    };
  }

  await user.save();
  sendSuccess(res, { user: publicUser(user) }, 'Your profile has been updated.');
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  const matches = await user.comparePassword(currentPassword);
  if (!matches) throw new ApiError(400, 'Your current password is incorrect.');
  await user.setPassword(newPassword);
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();
  await revokeAuthTokens(user._id);
  // Other devices are signed out; this one continues with a fresh token.
  sendSuccess(res, { token: signToken(user) }, 'Password changed. Other devices have been signed out.');
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const userId = await consumeAuthToken(req.body.token, 'verify_email');
  const user = userId && (await User.findById(userId));
  if (!user || !user.isActive) {
    throw new ApiError(400, 'This link is invalid, already used or expired. Request a new one.');
  }
  user.emailVerified = true;
  user.emailVerifiedAt = new Date();
  await user.save();
  await queueEmail({
    dedupeKey: `welcome:${user._id}`,
    user: user._id,
    to: user.email,
    template: 'welcome',
    data: { name: user.name },
  });
  sendSuccess(res, null, 'Your email address is confirmed.');
});

export const resendVerification = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);
  afterResponse(async () => {
    const user = await User.findOne({ email, isActive: true });
    if (user && !user.isEmailVerified()) await sendVerification(user);
  });
  sendSuccess(res, null, 'If that account still needs confirming, a new link is on its way.');
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);
  afterResponse(async () => {
    const user = await User.findOne({ email, isActive: true });
    if (!user || !emailConfigured()) return;
    const token = await issueAuthToken(user._id, 'reset_password');
    if (token) await sendSecretEmail({ to: user.email, template: 'resetPassword', data: { token } });
  });
  sendSuccess(res, null, 'If an account uses that address, a reset link is on its way. It expires in 30 minutes.');
});

export const resetPassword = asyncHandler(async (req, res) => {
  const userId = await consumeAuthToken(req.body.token, 'reset_password');
  const user = userId && (await User.findById(userId).select('+passwordHash'));
  if (!user || !user.isActive) {
    throw new ApiError(400, 'This link is invalid, already used or expired. Request a new one.');
  }
  await user.setPassword(req.body.password);
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  // Opening the link proves the person owns this address.
  if (!user.isEmailVerified()) {
    user.emailVerified = true;
    user.emailVerifiedAt = new Date();
  }
  await user.save();
  await revokeAuthTokens(user._id);
  sendSuccess(res, null, 'Your password has been changed. Please sign in.');
});

export const logout = asyncHandler(async (req, res) => {
  // JWT sessions are stateless; the client removes the token. The endpoint is
  // kept so the client has a consistent contract and can clear server cookies.
  sendSuccess(res, null, 'Logged out.');
});
