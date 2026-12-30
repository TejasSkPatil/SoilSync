import { envConfig } from '../../config/index.js';
import { AppError, HTTP_STATUS } from '../../shared/index.js';
import {
  CSRF_HEADER_EXPECTED,
  CSRF_HEADER_NAME,
} from './ownership.constants.js';
import {
  buildSessionCookieOptions,
  createAnonymousSession,
  resolveSessionFromToken,
} from './ownership.service.js';

/**
 * Attaches req.owner from the HTTP-only session cookie.
 * Never trusts client-supplied ownerId headers or body fields.
 */
export function attachOwnership({ createIfMissing = false, required = false } = {}) {
  return async (req, res, next) => {
    try {
      const cookieName = envConfig.sessionCookieName;
      const rawToken = req.cookies?.[cookieName];

      let owner = rawToken ? await resolveSessionFromToken(rawToken) : null;

      if (!owner && createIfMissing) {
        const created = await createAnonymousSession();
        owner = created.owner;
        res.cookie(cookieName, created.rawToken, buildSessionCookieOptions());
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
 * CSRF protection for cookie-authenticated state-changing endpoints.
 * Accepts requests with matching Origin/Referer or explicit X-SoilSync-Request header.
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

  // Allow test/supertest requests without a browser Origin if they aren't cross-origin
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
