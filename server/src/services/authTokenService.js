import crypto from 'node:crypto';
import AuthToken from '../models/AuthToken.js';

const LIFETIME_MS = {
  verify_email: 24 * 60 * 60 * 1000,
  reset_password: 30 * 60 * 1000,
};
const COOLDOWN_MS = 60 * 1000;

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

// Returns the raw token for the email link, or null if one was issued moments ago.
export const issueAuthToken = async (userId, type, { cooldown = true } = {}) => {
  if (cooldown) {
    const recent = await AuthToken.exists({
      user: userId,
      type,
      createdAt: { $gt: new Date(Date.now() - COOLDOWN_MS) },
    });
    if (recent) return null;
  }
  const token = crypto.randomBytes(32).toString('hex');
  // Only the newest link works.
  await AuthToken.deleteMany({ user: userId, type });
  await AuthToken.create({
    user: userId,
    type,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + LIFETIME_MS[type]),
  });
  return token;
};

// Atomically removes the token, so it can be used only once even by parallel requests.
export const consumeAuthToken = async (token, type) => {
  const record = await AuthToken.findOneAndDelete({
    tokenHash: hashToken(String(token)),
    type,
    expiresAt: { $gt: new Date() },
  });
  return record?.user || null;
};

export const revokeAuthTokens = (userId) => AuthToken.deleteMany({ user: userId });
