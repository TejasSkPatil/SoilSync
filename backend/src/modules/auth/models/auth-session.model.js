import mongoose from 'mongoose';

const authSessionSchema = new mongoose.Schema(
  {
    sessionHash: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    sessionRef: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    rememberMe: {
      type: Boolean,
      default: false,
    },
    userAgentSummary: {
      type: String,
      maxlength: 120,
      default: 'Browser Session',
    },
    lastActiveAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'auth_sessions',
    timestamps: true,
  }
);

authSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
authSessionSchema.index({ userId: 1, revokedAt: 1, expiresAt: -1 });

export const AuthSessionModel =
  mongoose.models.AuthSession || mongoose.model('AuthSession', authSessionSchema);
