import crypto from 'crypto';
import { argon2id } from '@noble/hashes/argon2.js';

const ARGON2_PARAMS = Object.freeze({
  m: 19456, // 19 MiB
  t: 2,
  p: 1,
  dkLen: 32,
});

export const MIN_PASSWORD_LENGTH = 10;
export const MAX_PASSWORD_LENGTH = 128;

export function validatePasswordStrength(password) {
  if (typeof password !== 'string') {
    return { valid: false, message: 'Password must be a string.' };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`,
    };
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return {
      valid: false,
      message: `Password cannot exceed ${MAX_PASSWORD_LENGTH} characters.`,
    };
  }
  return { valid: true };
}

/**
 * Hashes a password with Argon2id without trimming or transforming the input.
 */
export async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = argon2id(Buffer.from(password, 'utf8'), salt, ARGON2_PARAMS);
  const saltB64 = salt.toString('base64');
  const hashB64 = Buffer.from(hash).toString('base64');
  return `$argon2id$v=19$m=${ARGON2_PARAMS.m},t=${ARGON2_PARAMS.t},p=${ARGON2_PARAMS.p}$${saltB64}$${hashB64}`;
}

/**
 * Verifies a plaintext password against a stored Argon2id PHC string in constant time.
 */
export async function verifyPassword(password, storedHash) {
  if (!password || !storedHash || typeof storedHash !== 'string') {
    return false;
  }
  const parts = storedHash.split('$');
  if (parts.length !== 6 || parts[1] !== 'argon2id') {
    return false;
  }
  const paramMap = Object.fromEntries(
    parts[3].split(',').map((kv) => {
      const [k, v] = kv.split('=');
      return [k, Number(v)];
    })
  );
  const salt = Buffer.from(parts[4], 'base64');
  const expected = Buffer.from(parts[5], 'base64');
  if (!salt.length || !expected.length) {
    return false;
  }

  const derived = Buffer.from(
    argon2id(Buffer.from(password, 'utf8'), salt, {
      m: paramMap.m || ARGON2_PARAMS.m,
      t: paramMap.t || ARGON2_PARAMS.t,
      p: paramMap.p || ARGON2_PARAMS.p,
      dkLen: expected.length,
    })
  );

  if (derived.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, expected);
}
