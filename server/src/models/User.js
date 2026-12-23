import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const alertChannelsSchema = new mongoose.Schema(
  {
    inApp: { type: Boolean, default: true },
    calendar: { type: Boolean, default: true },
    whatsapp: { type: Boolean, default: false },
    email: { type: Boolean, default: true },
    browserPush: { type: Boolean, default: false },
  },
  { _id: false }
);

const budgetPreferenceSchema = new mongoose.Schema(
  {
    min: { type: Number, default: 0, min: 0 },
    max: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'PKR', trim: true, maxlength: 8 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 80 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address'],
    },
    passwordHash: { type: String, required: true, select: false },
    phone: { type: String, trim: true, default: '' },
    whatsappNumber: { type: String, trim: true, default: '' },
    role: { type: String, enum: ['user', 'admin'], default: 'user', index: true },
    avatar: { type: String, default: '' },
    bio: { type: String, default: '', maxlength: 500 },
    budgetPreference: { type: budgetPreferenceSchema, default: () => ({}) },
    travelPreferences: {
      interests: { type: [String], default: [] },
      dietary: { type: [String], default: [] },
      travelStyle: { type: String, default: 'slow' },
      wellnessGoals: { type: [String], default: [] },
      alertChannels: { type: alertChannelsSchema, default: () => ({}) },
    },
    notificationPreferences: {
      bookingReminders: { type: Boolean, default: true },
      itineraryReminders: { type: Boolean, default: true },
      departureReminders: { type: Boolean, default: true },
      marketing: { type: Boolean, default: false },
    },
    savedPlaces: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Place' }],
    // No default: accounts created before verification existed have no value and count as verified.
    emailVerified: { type: Boolean },
    emailVerifiedAt: { type: Date },
    // Raised on password change or reset, which signs out every older session.
    tokenVersion: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
  },
  {
    timestamps: true,
    // Never send the password hash in JSON, even if a route returns a user loaded with +passwordHash.
    // toObject() is unchanged, so toSafeJSON() and the password methods keep working as before.
    toJSON: {
      transform(doc, ret) {
        delete ret.passwordHash;
        delete ret.tokenVersion;
        return ret;
      },
    },
  }
);

userSchema.methods.setPassword = async function setPassword(password) {
  this.passwordHash = await bcrypt.hash(password, 12);
  return this.passwordHash;
};

userSchema.methods.comparePassword = function comparePassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};

userSchema.methods.isEmailVerified = function isEmailVerified() {
  return this.emailVerified !== false;
};

userSchema.methods.toSafeJSON = function toSafeJSON() {
  const obj = this.toObject();
  delete obj.passwordHash;
  delete obj.tokenVersion;
  obj.emailVerified = this.isEmailVerified();
  return obj;
};

export default mongoose.model('User', userSchema);
