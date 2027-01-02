import crypto from 'crypto';
import mongoose from 'mongoose';
import { envConfig } from '../../config/index.js';
import { AnonymousSessionModel } from './models/anonymous-session.model.js';
import {
  OWNER_ID_BYTES,
  OWNER_TYPES,
  SESSION_TOKEN_BYTES,
} from './ownership.constants.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// In-memory session fallback for ephemeral analysis handles when MongoDB is temporarily offline
const ephemeralSessions = new Map();

export function hashSessionToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

export function generateSessionToken() {
  return crypto.randomBytes(SESSION_TOKEN_BYTES).toString('base64url');
}

export function generateAnonymousOwnerId() {
  return `anon_${crypto.randomBytes(OWNER_ID_BYTES).toString('hex')}`;
}

export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

function getSessionExpiryDate() {
  return new Date(Date.now() + envConfig.anonymousSessionTtlDays * MS_PER_DAY);
}

export function buildSessionCookieOptions() {
  const isProd = envConfig.nodeEnv === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: envConfig.anonymousSessionTtlDays * MS_PER_DAY,
  };
}

/**
 * Resolves an existing anonymous session from a raw cookie token.
 * Checks MongoDB first when connected, then ephemeral fallback map.
 */
export async function resolveSessionFromToken(rawToken) {
  if (!rawToken || typeof rawToken !== 'string' || rawToken.length < 16) {
    return null;
  }

  const sessionHash = hashSessionToken(rawToken);
  const now = new Date();

  if (isDatabaseConnected()) {
    const doc = await AnonymousSessionModel.findOne({
      sessionHash,
      expiresAt: { $gt: now },
    }).lean();

    if (doc) {
      // Renew sliding expiry asynchronously without blocking request
      const nextExpiry = getSessionExpiryDate();
      AnonymousSessionModel.updateOne(
        { _id: doc._id },
        { $set: { lastSeenAt: now, expiresAt: nextExpiry } }
      ).catch(() => {});

      return {
        ownerId: doc.ownerId,
        ownerType: doc.ownerType || OWNER_TYPES.ANONYMOUS,
        sessionHash,
        persisted: true,
      };
    }
  }

  const cached = ephemeralSessions.get(sessionHash);
  if (cached && cached.expiresAt > now) {
    cached.lastSeenAt = now;
    cached.expiresAt = getSessionExpiryDate();
    if (isDatabaseConnected() && !cached.persisted) {
      await AnonymousSessionModel.updateOne(
        { sessionHash },
        {
          $setOnInsert: {
            sessionHash,
            ownerId: cached.ownerId,
            ownerType: OWNER_TYPES.ANONYMOUS,
          },
          $set: { lastSeenAt: now, expiresAt: cached.expiresAt },
        },
        { upsert: true }
      ).catch(() => {});
      cached.persisted = true;
    }
    return {
      ownerId: cached.ownerId,
      ownerType: OWNER_TYPES.ANONYMOUS,
      sessionHash,
      persisted: cached.persisted,
    };
  }

  return null;
}

/**
 * Creates a brand-new anonymous session and stores only its SHA-256 hash.
 */
export async function createAnonymousSession() {
  const rawToken = generateSessionToken();
  const sessionHash = hashSessionToken(rawToken);
  const ownerId = generateAnonymousOwnerId();
  const now = new Date();
  const expiresAt = getSessionExpiryDate();

  let persisted = false;
  if (isDatabaseConnected()) {
    await AnonymousSessionModel.create({
      sessionHash,
      ownerId,
      ownerType: OWNER_TYPES.ANONYMOUS,
      lastSeenAt: now,
      expiresAt,
    });
    persisted = true;
  }

  ephemeralSessions.set(sessionHash, {
    ownerId,
    ownerType: OWNER_TYPES.ANONYMOUS,
    lastSeenAt: now,
    expiresAt,
    persisted,
  });

  // Bound ephemeral cache size
  if (ephemeralSessions.size > 5000) {
    const oldestKey = ephemeralSessions.keys().next().value;
    if (oldestKey) ephemeralSessions.delete(oldestKey);
  }

  return {
    rawToken,
    owner: {
      ownerId,
      ownerType: OWNER_TYPES.ANONYMOUS,
      sessionHash,
      persisted,
    },
  };
}

export function clearEphemeralSessionsForTest() {
  ephemeralSessions.clear();
}
