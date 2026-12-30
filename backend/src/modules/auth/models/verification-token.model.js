import mongoose from 'mongoose';

const verificationTokenSchema = new mongoose.Schema(
  {
    tokenHash: {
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
    purpose: {
      type: String,
      enum: ['verify_email', 'reset_password', 'change_email'],
      required: true,
    },
    targetEmail: {
      type: String,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    consumedAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'verification_tokens',
    timestamps: true,
  }
);

verificationTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
verificationTokenSchema.index({ userId: 1, purpose: 1, consumedAt: 1 });

export const VerificationTokenModel =
  mongoose.models.VerificationToken ||
  mongoose.model('VerificationToken', verificationTokenSchema);
