import crypto from 'crypto';
import { envConfig } from '../../../config/index.js';
import { AuthSessionModel } from '../models/auth-session.model.js';

export function hashAuthToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

function summarizeUserAgent(ua = '') {
  const s = String(ua);
  const browser = s.includes('Edg')
    ? 'Edge'
    : s.includes('Chrome')
      ? 'Chrome'
      : s.includes('Firefox')
        ? 'Firefox'
        : s.includes('Safari')
          ? 'Safari'
          : 'Browser';
  const os = s.includes('Android')
    ? 'Android'
    : s.includes('iPhone') || s.includes('iPad')
      ? 'iOS'
      : s.includes('Mac OS')
        ? 'macOS'
        : s.includes('Windows')
          ? 'Windows'
          : s.includes('Linux')
            ? 'Linux'
            : 'Device';
  return `${browser} on ${os}`;
}

export function buildAuthCookieOptions(rememberMe = false) {
  const ttlSeconds = rememberMe
    ? envConfig.rememberMeTtlSeconds
    : envConfig.sessionTtlSeconds;
  return {
    httpOnly: true,
    secure: envConfig.nodeEnv === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: ttlSeconds * 1000,
  };
}

export function buildClearAuthCookieOptions() {
  return {
    httpOnly: true,
    secure: envConfig.nodeEnv === 'production',
    sameSite: 'lax',
    path: '/',
  };
}

export async function createAuthSession({ userId, rememberMe = false, userAgent = '' }) {
  const rawToken = crypto.randomBytes(32).toString('base64url');
  const sessionHash = hashAuthToken(rawToken);
  const sessionRef = `sess_${crypto.randomBytes(8).toString('hex')}`;
  const ttlSeconds = rememberMe
    ? envConfig.rememberMeTtlSeconds
    : envConfig.sessionTtlSeconds;
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000);

  await AuthSessionModel.create({
    sessionHash,
    sessionRef,
    userId,
    rememberMe,
    userAgentSummary: summarizeUserAgent(userAgent),
    lastActiveAt: new Date(),
    expiresAt,
    revokedAt: null,
  });

  return { rawToken, sessionRef, expiresAt };
}

export async function resolveAuthSession(rawToken) {
  if (!rawToken || typeof rawToken !== 'string' || rawToken.length < 16) {
    return null;
  }
  const sessionHash = hashAuthToken(rawToken);
  const now = new Date();
  const doc = await AuthSessionModel.findOne({
    sessionHash,
    revokedAt: null,
    expiresAt: { $gt: now },
  }).lean();

  if (!doc) return null;

  AuthSessionModel.updateOne(
    { _id: doc._id },
    { $set: { lastActiveAt: now } }
  ).catch(() => {});

  return doc;
}

export async function revokeSessionByHash(rawToken) {
  if (!rawToken) return;
  const sessionHash = hashAuthToken(rawToken);
  await AuthSessionModel.updateOne(
    { sessionHash, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
}

export async function revokeAllUserSessions(userId, exceptSessionRef = null) {
  const filter = { userId, revokedAt: null };
  if (exceptSessionRef) {
    filter.sessionRef = { $ne: exceptSessionRef };
  }
  await AuthSessionModel.updateMany(filter, { $set: { revokedAt: new Date() } });
}

export async function revokeSessionByRef({ userId, sessionRef }) {
  return AuthSessionModel.findOneAndUpdate(
    { userId, sessionRef, revokedAt: null },
    { $set: { revokedAt: new Date() } },
    { returnDocument: 'after' }
  ).lean();
}

export async function listActiveUserSessions(userId, currentSessionRef = null) {
  const now = new Date();
  const docs = await AuthSessionModel.find({
    userId,
    revokedAt: null,
    expiresAt: { $gt: now },
  })
    .sort({ lastActiveAt: -1 })
    .lean();

  return docs.map((d) => ({
    sessionRef: d.sessionRef,
    current: d.sessionRef === currentSessionRef,
    device: d.userAgentSummary || 'Browser Session',
    rememberMe: Boolean(d.rememberMe),
    lastActiveAt: d.lastActiveAt ? new Date(d.lastActiveAt).toISOString() : null,
    createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : null,
    expiresAt: d.expiresAt ? new Date(d.expiresAt).toISOString() : null,
  }));
}
