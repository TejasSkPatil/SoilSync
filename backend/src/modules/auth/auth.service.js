import crypto from 'crypto';
import { envConfig } from '../../config/index.js';
import { AppError, HTTP_STATUS } from '../../shared/index.js';
import { isDatabaseConnected } from '../ownership/ownership.service.js';
import { UserModel } from '../users/user.model.js';
import {
  buildResetPasswordEmailTemplate,
  buildVerifyEmailTemplate,
  sendTransactionalEmail,
} from '../../integrations/email/email.service.js';
import { verifyGoogleIdToken } from './services/google-auth.service.js';
import { hashPassword, verifyPassword } from './services/password.service.js';
import {
  createAuthSession,
  revokeAllUserSessions,
} from './services/session.service.js';
import { createSingleUseToken, consumeSingleUseToken } from './services/token.service.js';

function ensureDb() {
  if (!isDatabaseConnected()) {
    throw new AppError(
      'Database is currently unavailable. Please try again shortly.',
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      'DATABASE_UNAVAILABLE'
    );
  }
}

export function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function toPublicUserDto(userDoc) {
  return {
    id: userDoc.userId,
    displayName: userDoc.displayName,
    email: userDoc.email,
    emailVerified: Boolean(userDoc.emailVerified),
    hasPassword: Boolean(userDoc.passwordHash),
    googleLinked: Boolean(userDoc.googleSubject),
    preferredAreaUnit: userDoc.profile?.preferredAreaUnit || 'acre',
    preferredLanguage: userDoc.profile?.preferredLanguage || 'en',
    profile: {
      state: userDoc.profile?.state ?? null,
      district: userDoc.profile?.district ?? null,
      preferredLanguage: userDoc.profile?.preferredLanguage || 'en',
      preferredAreaUnit: userDoc.profile?.preferredAreaUnit || 'acre',
      primaryCrops: userDoc.profile?.primaryCrops || [],
    },
    preferences: {
      emailNotifications: Boolean(userDoc.preferences?.emailNotifications),
    },
    createdAt: userDoc.createdAt ? new Date(userDoc.createdAt).toISOString() : null,
  };
}

export async function registerFarmer({ displayName, email, password }) {
  ensureDb();
  const normalized = normalizeEmail(email);
  const existing = await UserModel.findOne({ normalizedEmail: normalized }).lean();
  if (existing && existing.accountStatus === 'active') {
    throw new AppError(
      'An account with this email already exists. Please sign in or reset your password.',
      409,
      'EMAIL_ALREADY_REGISTERED'
    );
  }

  const passwordHash = await hashPassword(password);
  const userId = `usr_${crypto.randomBytes(12).toString('hex')}`;

  const created = await UserModel.create({
    userId,
    displayName: displayName.trim(),
    email: email.trim(),
    normalizedEmail: normalized,
    emailVerified: false,
    passwordHash,
    accountStatus: 'active',
  });

  const { rawToken } = await createSingleUseToken({
    userId: created.userId,
    purpose: 'verify_email',
    ttlSeconds: envConfig.emailVerificationTtlSeconds,
  });

  const verifyUrl = `${envConfig.appPublicUrl}/verify-email?token=${encodeURIComponent(rawToken)}`;
  const mail = buildVerifyEmailTemplate({
    displayName: created.displayName,
    verifyUrl,
  });

  let emailDelivery = { delivered: false, mode: 'unconfigured' };
  try {
    emailDelivery = await sendTransactionalEmail({
      to: created.email,
      ...mail,
      meta: { purpose: 'verify_email', userId: created.userId },
    });
  } catch {
    // Preserve created account even if SMTP temporarily fails
    emailDelivery = { delivered: false, mode: 'failed' };
  }

  const safeUser = toPublicUserDto(created.toObject());
  return {
    user: safeUser,
    requiresEmailVerification: true,
    emailDelivered: emailDelivery.delivered,
  };
}

export async function loginFarmerWithPassword({
  email,
  password,
  rememberMe = false,
  userAgent = '',
}) {
  ensureDb();
  const normalized = normalizeEmail(email);
  const user = await UserModel.findOne({
    normalizedEmail: normalized,
    accountStatus: 'active',
  })
    .select('+passwordHash')
    .lean();

  if (!user || !user.passwordHash) {
    throw new AppError(
      'Your email or password is incorrect.',
      HTTP_STATUS.UNAUTHORIZED,
      'INVALID_CREDENTIALS'
    );
  }

  const match = await verifyPassword(password, user.passwordHash);
  if (!match) {
    throw new AppError(
      'Your email or password is incorrect.',
      HTTP_STATUS.UNAUTHORIZED,
      'INVALID_CREDENTIALS'
    );
  }

  if (!user.emailVerified) {
    throw new AppError(
      'Please verify your email address before signing in.',
      HTTP_STATUS.FORBIDDEN,
      'EMAIL_NOT_VERIFIED'
    );
  }

  const session = await createAuthSession({
    userId: user.userId,
    rememberMe,
    userAgent,
  });

  return {
    user: toPublicUserDto(user),
    session,
    rememberMe,
  };
}

export async function loginFarmerWithGoogle({
  idToken,
  rememberMe = false,
  userAgent = '',
  customVerifier,
}) {
  ensureDb();
  const identity = await verifyGoogleIdToken(idToken, { customVerifier });
  const normalized = normalizeEmail(identity.email);

  let user = await UserModel.findOne({
    googleSubject: identity.googleSubject,
    accountStatus: 'active',
  }).lean();

  if (!user) {
    // Do not silently merge with an existing password account if googleSubject is not linked
    const existingEmailUser = await UserModel.findOne({
      normalizedEmail: normalized,
      accountStatus: 'active',
    }).lean();

    if (existingEmailUser) {
      throw new AppError(
        'An account with this email already exists. Sign in with your password and link Google in Security Settings.',
        409,
        'ACCOUNT_LINK_REQUIRED'
      );
    }

    const userId = `usr_${crypto.randomBytes(12).toString('hex')}`;
    const created = await UserModel.create({
      userId,
      displayName: identity.displayName,
      email: identity.email,
      normalizedEmail: normalized,
      emailVerified: Boolean(identity.emailVerified),
      passwordHash: null,
      googleSubject: identity.googleSubject,
      accountStatus: 'active',
    });
    user = created.toObject();
  }

  const session = await createAuthSession({
    userId: user.userId,
    rememberMe,
    userAgent,
  });

  return {
    user: toPublicUserDto(user),
    session,
    rememberMe,
  };
}

export async function verifyFarmerEmail(rawToken) {
  ensureDb();
  const consumed = await consumeSingleUseToken({
    rawToken,
    purpose: 'verify_email',
  });
  if (!consumed) {
    throw new AppError(
      'This verification link is invalid or has expired.',
      HTTP_STATUS.BAD_REQUEST,
      'INVALID_VERIFICATION_TOKEN'
    );
  }

  const user = await UserModel.findOneAndUpdate(
    { userId: consumed.userId, accountStatus: 'active' },
    { $set: { emailVerified: true } },
    { new: true }
  ).lean();

  if (!user) {
    throw new AppError('Account not found.', HTTP_STATUS.NOT_FOUND, 'USER_NOT_FOUND');
  }

  return toPublicUserDto(user);
}

export async function resendVerificationEmail(email) {
  ensureDb();
  const normalized = normalizeEmail(email);
  const user = await UserModel.findOne({
    normalizedEmail: normalized,
    accountStatus: 'active',
  }).lean();

  if (user && !user.emailVerified) {
    const { rawToken } = await createSingleUseToken({
      userId: user.userId,
      purpose: 'verify_email',
      ttlSeconds: envConfig.emailVerificationTtlSeconds,
    });
    const verifyUrl = `${envConfig.appPublicUrl}/verify-email?token=${encodeURIComponent(rawToken)}`;
    const mail = buildVerifyEmailTemplate({
      displayName: user.displayName,
      verifyUrl,
    });
    await sendTransactionalEmail({
      to: user.email,
      ...mail,
      meta: { purpose: 'verify_email', userId: user.userId },
    }).catch(() => {});
  }

  // Enumeration-resistant response
  return {
    sent: true,
    message: 'If an unverified account exists for this email, verification instructions have been sent.',
  };
}

export async function requestFarmerPasswordReset(email) {
  ensureDb();
  const normalized = normalizeEmail(email);
  const user = await UserModel.findOne({
    normalizedEmail: normalized,
    accountStatus: 'active',
  }).lean();

  if (user) {
    const { rawToken } = await createSingleUseToken({
      userId: user.userId,
      purpose: 'reset_password',
      ttlSeconds: envConfig.passwordResetTtlSeconds,
    });
    const resetUrl = `${envConfig.appPublicUrl}/reset-password?token=${encodeURIComponent(rawToken)}`;
    const mail = buildResetPasswordEmailTemplate({
      displayName: user.displayName,
      resetUrl,
    });
    await sendTransactionalEmail({
      to: user.email,
      ...mail,
      meta: { purpose: 'reset_password', userId: user.userId },
    }).catch(() => {});
  }

  return {
    requested: true,
    message: 'If an eligible account exists for this email, password reset instructions will be sent.',
  };
}

export async function resetFarmerPassword({ rawToken, newPassword }) {
  ensureDb();
  const consumed = await consumeSingleUseToken({
    rawToken,
    purpose: 'reset_password',
  });
  if (!consumed) {
    throw new AppError(
      'This password reset link is invalid or has expired.',
      HTTP_STATUS.BAD_REQUEST,
      'INVALID_RESET_TOKEN'
    );
  }

  const passwordHash = await hashPassword(newPassword);
  await UserModel.updateOne(
    { userId: consumed.userId, accountStatus: 'active' },
    { $set: { passwordHash } }
  );

  // Revoke all existing sessions after password reset
  await revokeAllUserSessions(consumed.userId);
  return { reset: true };
}

export async function changeFarmerPassword({
  userId,
  currentPassword,
  newPassword,
  currentSessionRef,
}) {
  ensureDb();
  const user = await UserModel.findOne({ userId, accountStatus: 'active' })
    .select('+passwordHash')
    .lean();

  if (!user || !user.passwordHash) {
    throw new AppError(
      'Password login is not enabled for this account.',
      HTTP_STATUS.BAD_REQUEST,
      'PASSWORD_NOT_CONFIGURED'
    );
  }

  const match = await verifyPassword(currentPassword, user.passwordHash);
  if (!match) {
    throw new AppError(
      'Current password is incorrect.',
      HTTP_STATUS.UNAUTHORIZED,
      'INVALID_CREDENTIALS'
    );
  }

  const passwordHash = await hashPassword(newPassword);
  await UserModel.updateOne({ userId }, { $set: { passwordHash } });
  await revokeAllUserSessions(userId, currentSessionRef);
  return { changed: true };
}

export async function linkGoogleToAccount({ userId, idToken, customVerifier }) {
  ensureDb();
  const identity = await verifyGoogleIdToken(idToken, { customVerifier });
  const existingHolder = await UserModel.findOne({
    googleSubject: identity.googleSubject,
    accountStatus: 'active',
  }).lean();

  if (existingHolder && existingHolder.userId !== userId) {
    throw new AppError(
      'This Google account is already linked to another SoilSync user.',
      409,
      'GOOGLE_ALREADY_LINKED'
    );
  }

  const updated = await UserModel.findOneAndUpdate(
    { userId, accountStatus: 'active' },
    { $set: { googleSubject: identity.googleSubject } },
    { new: true }
  )
    .select('+passwordHash')
    .lean();

  return toPublicUserDto(updated);
}

export async function unlinkGoogleFromAccount(userId) {
  ensureDb();
  const user = await UserModel.findOne({ userId, accountStatus: 'active' })
    .select('+passwordHash')
    .lean();

  if (!user) {
    throw new AppError('Account not found.', HTTP_STATUS.NOT_FOUND, 'USER_NOT_FOUND');
  }
  if (!user.passwordHash) {
    throw new AppError(
      'Cannot unlink Google because no password is set on this account.',
      HTTP_STATUS.BAD_REQUEST,
      'CANNOT_UNLINK_LAST_LOGIN_METHOD'
    );
  }

  const updated = await UserModel.findOneAndUpdate(
    { userId },
    { $unset: { googleSubject: 1 } },
    { new: true }
  )
    .select('+passwordHash')
    .lean();

  return toPublicUserDto(updated);
}
