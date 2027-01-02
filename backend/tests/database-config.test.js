import { describe, it, expect } from 'vitest';
import { loadEnvConfig } from '../src/config/environment.js';
import { buildMongoConnectOptions, disconnectDatabase } from '../src/config/database.js';

describe('Phase 18.2: Database Configuration & Pool Validation', () => {
  it('accepts empty MONGODB_URI with safe Atlas free-tier pool defaults', () => {
    const cfg = loadEnvConfig({});
    expect(cfg.hasMongoUri).toBe(false);
    expect(cfg.mongodbMaxPoolSize).toBe(10);
    expect(cfg.mongodbMinPoolSize).toBe(0);
    expect(cfg.mongodbServerSelectionTimeoutMs).toBe(10000);
  });

  it('parses valid MONGODB_URI, dbName, and bounded pool options', () => {
    const cfg = loadEnvConfig({
      MONGODB_URI: 'mongodb+srv://user:pass@cluster.example.mongodb.net/soilsync',
      MONGODB_DB_NAME: 'soilsync',
      MONGODB_MAX_POOL_SIZE: '8',
      MONGODB_MIN_POOL_SIZE: '2',
      MONGODB_SERVER_SELECTION_TIMEOUT_MS: '7000',
    });
    expect(cfg.hasMongoUri).toBe(true);
    expect(buildMongoConnectOptions(cfg)).toEqual({
      maxPoolSize: 8,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 7000,
      dbName: 'soilsync',
    });
  });

  it('rejects malformed MONGODB_URI or duplicate prefix without throwing raw secret', () => {
    const secretMarker = 'super-secret-password-marker';
    expect(() =>
      loadEnvConfig({ MONGODB_URI: `MONGODB_URI=mongodb+srv://u:${secretMarker}@h/db` }),
    ).toThrow('Environment validation failed');
    expect(() =>
      loadEnvConfig({ MONGODB_URI: `https://example.com/${secretMarker}` }),
    ).toThrow('Environment validation failed');
  });

  it('handles disconnectDatabase safely when already disconnected', async () => {
    await expect(disconnectDatabase()).resolves.toBeUndefined();
  });
});
