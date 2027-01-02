import mongoose from 'mongoose';
import { OWNER_TYPES } from '../ownership.constants.js';

const anonymousSessionSchema = new mongoose.Schema(
  {
    sessionHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    ownerId: {
      type: String,
      required: true,
      index: true,
    },
    ownerType: {
      type: String,
      enum: [OWNER_TYPES.ANONYMOUS],
      default: OWNER_TYPES.ANONYMOUS,
      required: true,
    },
    lastSeenAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    collection: 'anonymous_sessions',
    timestamps: true,
  }
);

anonymousSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const AnonymousSessionModel =
  mongoose.models.AnonymousSession ||
  mongoose.model('AnonymousSession', anonymousSessionSchema);
