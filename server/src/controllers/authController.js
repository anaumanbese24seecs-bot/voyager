import User from '../models/User.js';
import { ApiError, asyncHandler } from '../utils/ApiError.js';
import { signToken } from '../middleware/auth.js';
import { sendSuccess } from '../utils/response.js';

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

const authPayload = (user, token) => ({
  token,
  user: user.toSafeJSON(),
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone = '' } = req.body;
  const normalized = normalizeEmail(email);
  const existing = await User.findOne({ email: normalized });
  if (existing) throw new ApiError(409, 'An account with this email already exists.');

  const user = new User({ name, email: normalized, phone, whatsappNumber: phone });
  user.role = 'user';
  await user.setPassword(password);
  await user.save();

  const token = signToken(user);
  sendSuccess(res, authPayload(user, token), 'Welcome to Voyager. Your account is ready.', 201);
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: normalizeEmail(email) }).select('+passwordHash');
  if (!user) throw new ApiError(401, 'Invalid email or password.');
  if (!user.isActive) throw new ApiError(403, 'This account has been deactivated. Please contact support.');
  const matches = await user.comparePassword(password);
  if (!matches) throw new ApiError(401, 'Invalid email or password.');
  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });
  const token = signToken(user);
  sendSuccess(res, authPayload(user, token), `Welcome back, ${user.name.split(' ')[0]}.`);
});

export const getMe = asyncHandler(async (req, res) => {
  sendSuccess(res, { user: req.user.toSafeJSON() }, 'Profile loaded.');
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
  sendSuccess(res, { user: user.toSafeJSON() }, 'Your profile has been updated.');
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');
  const matches = await user.comparePassword(currentPassword);
  if (!matches) throw new ApiError(401, 'Your current password is incorrect.');
  await user.setPassword(newPassword);
  await user.save();
  sendSuccess(res, null, 'Password changed successfully.');
});

export const logout = asyncHandler(async (req, res) => {
  // JWT sessions are stateless; the client removes the token. The endpoint is
  // kept so the client has a consistent contract and can clear server cookies.
  sendSuccess(res, null, 'Logged out.');
});
