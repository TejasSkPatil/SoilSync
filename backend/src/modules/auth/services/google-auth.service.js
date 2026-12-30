import { OAuth2Client } from 'google-auth-library';
import { envConfig } from '../../../config/index.js';
import { AppError, HTTP_STATUS } from '../../../shared/index.js';

let oauthClient = null;

function getClient() {
  if (!oauthClient && envConfig.googleClientId) {
    oauthClient = new OAuth2Client(envConfig.googleClientId);
  }
  return oauthClient;
}

export async function verifyGoogleIdToken(idToken, { customVerifier } = {}) {
  if (typeof customVerifier === 'function') {
    return customVerifier(idToken);
  }

  if (!envConfig.hasGoogleAuth) {
    throw new AppError(
      'Google Sign-In is not configured on this server.',
      HTTP_STATUS.SERVICE_UNAVAILABLE,
      'GOOGLE_AUTH_UNAVAILABLE'
    );
  }

  const client = getClient();
  const ticket = await client.verifyIdToken({
    idToken,
    audience: envConfig.googleClientId,
  });

  const payload = ticket.getPayload();
  if (!payload || !payload.sub || !payload.email) {
    throw new AppError(
      'Invalid Google identity credential.',
      HTTP_STATUS.UNAUTHORIZED,
      'INVALID_GOOGLE_CREDENTIAL'
    );
  }

  return {
    googleSubject: payload.sub,
    email: payload.email,
    emailVerified: Boolean(payload.email_verified),
    displayName: payload.name || payload.email.split('@')[0],
  };
}
