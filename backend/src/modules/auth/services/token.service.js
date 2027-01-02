import crypto from 'crypto';
import { VerificationTokenModel } from '../models/verification-token.model.js';

export function hashVerificationToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

export async function createSingleUseToken({
  userId,
  purpose,
  ttlSeconds,
  targetEmail = null,
}) {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashVerificationToken(rawToken);
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

  // Invalidate any prior unconsumed tokens of same purpose for this user
  await VerificationTokenModel.updateMany(
    { userId, purpose, consumedAt: null },
    { $set: { consumedAt: new Date() } }
  );

  await VerificationTokenModel.create({
    tokenHash,
    userId,
    purpose,
    targetEmail,
    expiresAt,
    consumedAt: null,
  });

  return { rawToken, expiresAt };
}

export async function consumeSingleUseToken({ rawToken, purpose }) {
  if (!rawToken || typeof rawToken !== 'string' || rawToken.length < 16) {
    return null;
  }
  const tokenHash = hashVerificationToken(rawToken);
  const now = new Date();

  return VerificationTokenModel.findOneAndUpdate(
    {
      tokenHash,
      purpose,
      consumedAt: null,
      expiresAt: { $gt: now },
    },
    { $set: { consumedAt: now } },
    { returnDocument: 'after' }
  ).lean();
}
