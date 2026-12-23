import mongoose from 'mongoose';

// Email verification and password reset tokens. Only the SHA-256 hash is stored;
// the raw token exists only in the email link.
const authTokenSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: ['verify_email', 'reset_password'], required: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

authTokenSchema.index({ user: 1, type: 1 });
// MongoDB removes expired tokens automatically.
authTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('AuthToken', authTokenSchema);
