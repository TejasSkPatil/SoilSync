import mongoose from 'mongoose';

const userProfileSchema = new mongoose.Schema(
  {
    state: { type: String, trim: true, maxlength: 80, default: null },
    district: { type: String, trim: true, maxlength: 80, default: null },
    preferredLanguage: {
      type: String,
      enum: ['en', 'hi', 'mr'],
      default: 'en',
    },
    preferredAreaUnit: {
      type: String,
      enum: ['acre', 'hectare'],
      default: 'acre',
    },
    primaryCrops: {
      type: [String],
      default: [],
      validate: [(arr) => arr.length <= 10, 'Maximum 10 primary crops allowed'],
    },
  },
  { _id: false }
);

const userPreferencesSchema = new mongoose.Schema(
  {
    emailNotifications: { type: Boolean, default: false },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    displayName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      maxlength: 254,
    },
    normalizedEmail: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    emailVerified: {
      type: Boolean,
      default: false,
    },
    passwordHash: {
      type: String,
      default: null,
      select: false,
    },
    googleSubject: {
      type: String,
      default: undefined,
    },
    profile: {
      type: userProfileSchema,
      default: () => ({}),
    },
    preferences: {
      type: userPreferencesSchema,
      default: () => ({}),
    },
    accountStatus: {
      type: String,
      enum: ['active', 'deleted'],
      default: 'active',
    },
  },
  {
    collection: 'users',
    timestamps: true,
  }
);

userSchema.index(
  { googleSubject: 1 },
  { unique: true, partialFilterExpression: { googleSubject: { $type: 'string' } } }
);

export const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
