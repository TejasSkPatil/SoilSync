export const OWNER_TYPES = Object.freeze({
  ANONYMOUS: 'anonymous',
  USER: 'user',
});

export const SESSION_TOKEN_BYTES = 32;
export const OWNER_ID_BYTES = 16;
export const CSRF_HEADER_NAME = 'x-soilsync-request';
export const CSRF_HEADER_EXPECTED = '1';
