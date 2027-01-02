import { AppError, HTTP_STATUS } from '../../shared/index.js';
import { AuthSessionModel } from '../auth/models/auth-session.model.js';
import { VerificationTokenModel } from '../auth/models/verification-token.model.js';
import { toPublicUserDto } from '../auth/auth.service.js';
import { verifyPassword } from '../auth/services/password.service.js';
import { AnalysisHandleModel } from '../reports/models/analysis-handle.model.js';
import { ReportModel } from '../reports/models/report.model.js';
import { UserModel } from './user.model.js';

export async function getUserProfileById(userId) {
  const user = await UserModel.findOne({ userId, accountStatus: 'active' })
    .select('+passwordHash')
    .lean();
  if (!user) {
    throw new AppError('User account not found.', HTTP_STATUS.NOT_FOUND, 'USER_NOT_FOUND');
  }
  return toPublicUserDto(user);
}

export async function updateUserProfileById(userId, updates) {
  const setPayload = {};
  if (updates.displayName !== undefined) {
    setPayload.displayName = updates.displayName.trim();
  }
  if (updates.state !== undefined) {
    setPayload['profile.state'] = updates.state ? updates.state.trim() : null;
  }
  if (updates.district !== undefined) {
    setPayload['profile.district'] = updates.district ? updates.district.trim() : null;
  }
  if (updates.preferredAreaUnit !== undefined) {
    setPayload['profile.preferredAreaUnit'] = updates.preferredAreaUnit;
  }
  if (updates.preferredLanguage !== undefined) {
    setPayload['profile.preferredLanguage'] = updates.preferredLanguage;
  }
  if (updates.primaryCrops !== undefined) {
    setPayload['profile.primaryCrops'] = updates.primaryCrops;
  }
  if (updates.emailNotifications !== undefined) {
    setPayload['preferences.emailNotifications'] = Boolean(updates.emailNotifications);
  }

  const updated = await UserModel.findOneAndUpdate(
    { userId, accountStatus: 'active' },
    { $set: setPayload },
    { returnDocument: 'after', runValidators: true }
  )
    .select('+passwordHash')
    .lean();

  if (!updated) {
    throw new AppError('User account not found.', HTTP_STATUS.NOT_FOUND, 'USER_NOT_FOUND');
  }
  return toPublicUserDto(updated);
}

export async function deleteUserAccountById({ userId, password, confirmationText }) {
  if (confirmationText !== 'DELETE') {
    throw new AppError(
      'Please type DELETE to confirm permanent account deletion.',
      HTTP_STATUS.BAD_REQUEST,
      'DELETION_CONFIRMATION_REQUIRED'
    );
  }

  const user = await UserModel.findOne({ userId, accountStatus: 'active' })
    .select('+passwordHash')
    .lean();
  if (!user) {
    throw new AppError('User account not found.', HTTP_STATUS.NOT_FOUND, 'USER_NOT_FOUND');
  }

  if (user.passwordHash) {
    if (!password) {
      throw new AppError(
        'Please enter your current password to delete your account.',
        HTTP_STATUS.BAD_REQUEST,
        'PASSWORD_REQUIRED'
      );
    }
    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      throw new AppError(
        'Current password is incorrect.',
        HTTP_STATUS.UNAUTHORIZED,
        'INVALID_CREDENTIALS'
      );
    }
  }

  const [reportsResult] = await Promise.all([
    ReportModel.deleteMany({ ownerId: userId, ownerType: 'user' }),
    AnalysisHandleModel.deleteMany({ ownerId: userId }),
    AuthSessionModel.deleteMany({ userId }),
    VerificationTokenModel.deleteMany({ userId }),
    UserModel.deleteOne({ userId }),
  ]);

  return {
    deleted: true,
    removedReports: reportsResult?.deletedCount ?? 0,
  };
}
