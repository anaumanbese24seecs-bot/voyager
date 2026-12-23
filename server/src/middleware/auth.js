import jwt from 'jsonwebtoken';
import { env, verificationEnforced } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/ApiError.js';
import User from '../models/User.js';

export const signToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role, tv: user.tokenVersion || 0 }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });

export const protect = asyncHandler(async (req, res, next) => {
  let token;
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) token = header.split(' ')[1];

  if (!token) throw new ApiError(401, 'Authentication required. Please log in.');

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch (error) {
    throw new ApiError(401, 'Your session has expired. Please log in again.');
  }

  const user = await User.findById(payload.sub).select('+passwordHash');
  if (!user || !user.isActive) throw new ApiError(401, 'Account not found or deactivated.');

  // Tokens issued before versions existed count as version 0.
  if ((payload.tv || 0) !== (user.tokenVersion || 0)) {
    throw new ApiError(401, 'Your session has expired. Please log in again.');
  }

  req.user = user;
  next();
});

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return next(new ApiError(401, 'Authentication required.'));
  if (!roles.includes(req.user.role)) {
    return next(new ApiError(403, 'You do not have permission to perform this action.'));
  }
  return next();
};

export const requireVerifiedEmail = (req, res, next) => {
  if (verificationEnforced() && !req.user.isEmailVerified()) {
    return next(new ApiError(403, 'Please confirm your email address before booking. Check your inbox or request a new link.'));
  }
  return next();
};

export const adminOnly = requireRole('admin');
