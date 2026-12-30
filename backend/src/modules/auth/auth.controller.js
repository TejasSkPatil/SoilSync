import { envConfig } from '../../config/index.js';
import { AppError, HTTP_STATUS, asyncHandler, sendSuccess } from '../../shared/index.js';
import { getEligibleGuestReports } from '../ownership/guest-migration.service.js';
import {
  changeFarmerPassword,
  linkGoogleToAccount,
  loginFarmerWithGoogle,
  loginFarmerWithPassword,
  registerFarmer,
  requestFarmerPasswordReset,
  resendVerificationEmail,
  resetFarmerPassword,
  toPublicUserDto,
  unlinkGoogleFromAccount,
  verifyFarmerEmail,
} from './auth.service.js';
import {
  buildAuthCookieOptions,
  buildClearAuthCookieOptions,
  listActiveUserSessions,
  revokeAllUserSessions,
  revokeSessionByHash,
  revokeSessionByRef,
} from './services/session.service.js';

export const registerController = asyncHandler(async (req, res) => {
  const result = await registerFarmer(req.body);
  return sendSuccess(res, result, { statusCode: HTTP_STATUS.CREATED });
});

export const loginController = asyncHandler(async (req, res) => {
  const result = await loginFarmerWithPassword({
    ...req.body,
    userAgent: req.get('user-agent') || '',
  });

  res.cookie(
    envConfig.authCookieName,
    result.session.rawToken,
    buildAuthCookieOptions(result.rememberMe)
  );

  const guestInfo = await getEligibleGuestReports({
    guestOwnerId: req.guestOwner?.ownerId,
  });

  return sendSuccess(res, {
    authenticated: true,
    user: result.user,
    guestReportsCount: guestInfo.count,
  });
});

export const googleLoginController = asyncHandler(async (req, res) => {
  const result = await loginFarmerWithGoogle({
    ...req.body,
    userAgent: req.get('user-agent') || '',
  });

  res.cookie(
    envConfig.authCookieName,
    result.session.rawToken,
    buildAuthCookieOptions(result.rememberMe)
  );

  const guestInfo = await getEligibleGuestReports({
    guestOwnerId: req.guestOwner?.ownerId,
  });

  return sendSuccess(res, {
    authenticated: true,
    user: result.user,
    guestReportsCount: guestInfo.count,
  });
});

export const meController = asyncHandler(async (req, res) => {
  if (!req.authUser) {
    return sendSuccess(res, {
      authenticated: false,
      user: null,
      googleClientId: envConfig.hasGoogleAuth ? envConfig.googleClientId : null,
      guestReportsCount: (
        await getEligibleGuestReports({ guestOwnerId: req.guestOwner?.ownerId })
      ).count,
    });
  }

  const guestInfo = await getEligibleGuestReports({
    guestOwnerId: req.guestOwner?.ownerId,
  });

  return sendSuccess(res, {
    authenticated: true,
    user: toPublicUserDto(req.authUser),
    googleClientId: envConfig.hasGoogleAuth ? envConfig.googleClientId : null,
    guestReportsCount: guestInfo.count,
  });
});

export const logoutController = asyncHandler(async (req, res) => {
  const rawToken = req.cookies?.[envConfig.authCookieName];
  if (rawToken) {
    await revokeSessionByHash(rawToken).catch(() => {});
  }
  res.clearCookie(envConfig.authCookieName, buildClearAuthCookieOptions());
  return sendSuccess(res, { authenticated: false, loggedOut: true });
});

export const logoutAllController = asyncHandler(async (req, res) => {
  await revokeAllUserSessions(req.authUser.userId);
  res.clearCookie(envConfig.authCookieName, buildClearAuthCookieOptions());
  return sendSuccess(res, { authenticated: false, loggedOutAll: true });
});

export const verifyEmailController = asyncHandler(async (req, res) => {
  const user = await verifyFarmerEmail(req.body.token);
  return sendSuccess(res, { verified: true, user });
});

export const resendVerificationController = asyncHandler(async (req, res) => {
  const data = await resendVerificationEmail(req.body.email);
  return sendSuccess(res, data);
});

export const forgotPasswordController = asyncHandler(async (req, res) => {
  const data = await requestFarmerPasswordReset(req.body.email);
  return sendSuccess(res, data);
});

export const resetPasswordController = asyncHandler(async (req, res) => {
  const data = await resetFarmerPassword({
    rawToken: req.body.token,
    newPassword: req.body.newPassword,
  });
  return sendSuccess(res, data);
});

export const changePasswordController = asyncHandler(async (req, res) => {
  const data = await changeFarmerPassword({
    userId: req.authUser.userId,
    currentPassword: req.body.currentPassword,
    newPassword: req.body.newPassword,
    currentSessionRef: req.authSession.sessionRef,
  });
  return sendSuccess(res, data);
});

export const listSessionsController = asyncHandler(async (req, res) => {
  const sessions = await listActiveUserSessions(
    req.authUser.userId,
    req.authSession.sessionRef
  );
  return sendSuccess(res, { sessions });
});

export const revokeSessionController = asyncHandler(async (req, res) => {
  const revoked = await revokeSessionByRef({
    userId: req.authUser.userId,
    sessionRef: req.params.sessionReference,
  });
  if (!revoked) {
    throw new AppError('Session not found.', HTTP_STATUS.NOT_FOUND, 'SESSION_NOT_FOUND');
  }
  return sendSuccess(res, { revoked: true, sessionRef: revoked.sessionRef });
});

export const linkGoogleController = asyncHandler(async (req, res) => {
  const user = await linkGoogleToAccount({
    userId: req.authUser.userId,
    idToken: req.body.idToken,
  });
  return sendSuccess(res, { user });
});

export const unlinkGoogleController = asyncHandler(async (req, res) => {
  const user = await unlinkGoogleFromAccount(req.authUser.userId);
  return sendSuccess(res, { user });
});
