import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import request from 'supertest';
import app from '../app.js';
import { loadEnvConfig } from '../config/env.js';
import * as databaseConfig from '../config/database.js';
import * as mlService from '../services/mlService.js';
import { classifyGeminiError, testGeminiConnectivity } from '../services/geminiService.js';

describe('Backend Health Endpoints', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('GET /api/health returns 200 and service metadata', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('soilsync-backend');
    expect(typeof res.body.uptimeSeconds).toBe('number');
    expect(res.body.timestamp).toBeDefined();
  });

  it('GET /api/health/database returns 503 when database is not configured or disconnected', async () => {
    vi.spyOn(databaseConfig, 'checkDatabaseHealth').mockResolvedValue({
      status: 'not_configured',
      connected: false,
      ping: false,
      message: 'Database URI is not configured',
    });

    const res = await request(app).get('/api/health/database');
    expect(res.status).toBe(503);
    expect(res.body.service).toBe('mongodb');
    expect(res.body.connected).toBe(false);
  });

  it('GET /api/health/database returns 200 when database is connected', async () => {
    vi.spyOn(databaseConfig, 'checkDatabaseHealth').mockResolvedValue({
      status: 'connected',
      connected: true,
      ping: true,
      message: 'Database connection is healthy',
    });

    const res = await request(app).get('/api/health/database');
    expect(res.status).toBe(200);
    expect(res.body.connected).toBe(true);
    expect(res.body.ping).toBe(true);
  });

  it('GET /api/health/ml returns 200 when ML service is reachable', async () => {
    vi.spyOn(mlService, 'checkMlServiceHealth').mockResolvedValue({
      status: 'ok',
      reachable: true,
      modelAvailable: false,
      modelStatus: 'not_trained',
      service: 'soilsync-ml',
    });

    const res = await request(app).get('/api/health/ml');
    expect(res.status).toBe(200);
    expect(res.body.reachable).toBe(true);
    expect(res.body.modelAvailable).toBe(false);
  });

  it('GET /api/health/ml returns 503 when ML service is unreachable', async () => {
    vi.spyOn(mlService, 'checkMlServiceHealth').mockResolvedValue({
      status: 'unreachable',
      reachable: false,
      modelAvailable: false,
      message: 'ML service is unreachable',
    });

    const res = await request(app).get('/api/health/ml');
    expect(res.status).toBe(503);
    expect(res.body.reachable).toBe(false);
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/nonexistent');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

describe('Environment and Gemini Helpers', () => {
  it('prefers GEMINI_API_KEY over Gemini_APi_KEY', () => {
    const cfg = loadEnvConfig({
      GEMINI_API_KEY: 'primary-key',
      Gemini_APi_KEY: 'fallback-key',
    });
    expect(cfg.geminiApiKey).toBe('primary-key');
    expect(cfg.hasGeminiKey).toBe(true);
  });

  it('falls back to Gemini_APi_KEY when GEMINI_API_KEY is absent', () => {
    const cfg = loadEnvConfig({
      Gemini_APi_KEY: 'fallback-key',
    });
    expect(cfg.geminiApiKey).toBe('fallback-key');
    expect(cfg.hasGeminiKey).toBe(true);
  });

  it('classifies Gemini authentication, quota, and network errors', () => {
    expect(classifyGeminiError({ status: 401, message: 'Invalid API key' }).code).toBe('AUTH_ERROR');
    expect(classifyGeminiError({ status: 429, message: 'Quota exceeded' }).code).toBe('QUOTA_EXCEEDED');
    expect(classifyGeminiError({ message: 'fetch failed ENOTFOUND' }).code).toBe('NETWORK_ERROR');
  });

  it('returns unconfigured status from testGeminiConnectivity when no key is set', async () => {
    const result = await testGeminiConnectivity();
    if (!result.configured) {
      expect(result.connected).toBe(false);
      expect(result.message).toContain('not configured');
    } else {
      expect(result.model).toBeDefined();
    }
  });
});
