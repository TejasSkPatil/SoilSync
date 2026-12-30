import { envConfig } from '../../config/index.js';
import { AppError, HTTP_STATUS } from '../../shared/index.js';
import { resolveAuthSession } from '../auth/services/session.service.js';
import { UserModel } from '../users/user.model.js';
import {
  CSRF_HEADER_EXPECTED,
  CSRF_HEADER_NAME,
  OWNER_TYPES,
} from './ownership.constants.js';
import {
  buildSessionCookieOptions,
  createAnonymousSession,
  isDatabaseConnected,
  resolveSessionFromToken,
} from './ownership.service.js';

/**
 * Attaches req.owner from authenticated user session cookie (soilsync_auth)
 * or falls back to anonymous guest session cookie (soilsync_sid).
 * Also attaches req.guestOwner when a guest cookie exists alongside auth.
 */
export function attachOwnership({ createIfMissing = false, required = false } = {}) {
  return async (req, res, next) => {
    try {
      const guestCookieName = envConfig.sessionCookieName;
      const rawGuestToken = req.cookies?.[guestCookieName];
      const guestOwner = rawGuestToken
        ? await resolveSessionFromToken(rawGuestToken)
        : null;
      req.guestOwner = guestOwner;

      const authCookieName = envConfig.authCookieName;
      const rawAuthToken = req.cookies?.[authCookieName];
      if (rawAuthToken && isDatabaseConnected()) {
        const authSession = await resolveAuthSession(rawAuthToken);
        if (authSession) {
          const user = await UserModel.findOne({
            userId: authSession.userId,
            accountStatus: 'active',
          })
            .select('+passwordHash')
            .lean();
          if (user) {
            req.authSession = authSession;
            req.authUser = user;
            req.owner = {
              ownerId: user.userId,
              ownerType: OWNER_TYPES.USER,
              sessionRef: authSession.sessionRef,
            };
            return next();
          }
        }
      }

      let owner = guestOwner;
      if (!owner && createIfMissing) {
        const created = await createAnonymousSession();
        owner = created.owner;
        req.guestOwner = owner;
        res.cookie(guestCookieName, created.rawToken, buildSessionCookieOptions());
      }

      if (!owner && required) {
        return next(
          new AppError(
            'Your report session has expired or is missing. Please refresh and try again.',
            HTTP_STATUS.UNAUTHORIZED,
            'SESSION_EXPIRED'
          )
        );
      }

      req.owner = owner;
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

/**
 * Requires an authenticated SoilSync user account.
 */
export function requireAuth(req, _res, next) {
  if (!req.authUser || !req.authSession) {
    return next(
      new AppError(
        'Please sign in to access this feature.',
        HTTP_STATUS.UNAUTHORIZED,
        'AUTHENTICATION_REQUIRED'
      )
    );
  }
  return next();
}

/**
 * CSRF protection for cookie-authenticated state-changing endpoints.
 */
export function requireCsrfProtection(req, _res, next) {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return next();
  }

  const customHeader = req.get(CSRF_HEADER_NAME);
  if (customHeader === CSRF_HEADER_EXPECTED) {
    return next();
  }

  const origin = req.get('origin');
  const allowedOrigin = envConfig.clientUrl;
  if (origin && origin === allowedOrigin) {
    return next();
  }

  if (!origin && envConfig.nodeEnv === 'test') {
    return next();
  }

  return next(
    new AppError(
      'Cross-site request verification failed. Please retry from the SoilSync app.',
      HTTP_STATUS.FORBIDDEN,
      'CSRF_VALIDATION_FAILED'
    )
  );
}
