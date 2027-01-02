import { describe, it, expect, vi, afterEach } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { loadEnvConfig } from '../src/config/environment.js';
import * as databaseConfig from '../src/config/database.js';
import * as mlService from '../src/integrations/ml/ml.service.js';
import { mapGeminiError } from '../src/integrations/gemini/gemini.errors.js';
import * as geminiClient from '../src/integrations/gemini/gemini.client.js';
import { testGeminiConnectivity } from '../src/integrations/gemini/gemini.service.js';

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

  it('maps Gemini authentication, quota, timeout, and network errors', () => {
    expect(mapGeminiError({ status: 401, message: 'Invalid API key' }).code).toBe('AI_SERVICE_UNAVAILABLE');
    expect(mapGeminiError({ status: 429, message: 'Quota exceeded' }).code).toBe('AI_RATE_LIMITED');
    expect(mapGeminiError({ name: 'AbortError', message: 'aborted' }).code).toBe('EXTRACTION_TIMEOUT');
    expect(mapGeminiError({ message: 'fetch failed ENOTFOUND' }).code).toBe('AI_SERVICE_UNAVAILABLE');
  });

  afterEach(() => vi.restoreAllMocks());

  it('retains Gemini model and timeout defaults and honors server overrides', () => {
    expect(loadEnvConfig({})).toMatchObject({ geminiModel: 'gemini-2.5-flash', geminiTimeoutMs: 45000 });
    expect(loadEnvConfig({ GEMINI_MODEL: 'custom', GEMINI_TIMEOUT_MS: '12000' }))
      .toMatchObject({ geminiModel: 'custom', geminiTimeoutMs: 12000 });
  });

  it('returns unconfigured status from testGeminiConnectivity when no key is set', async () => {
    vi.spyOn(geminiClient, 'getGeminiClient').mockReturnValue(null);
    const result = await testGeminiConnectivity();
    expect(result.configured).toBe(false);
    expect(result.connected).toBe(false);
    expect(result.message).toContain('not configured');
  });

  it('checks a configured Gemini model without making a live request', async () => {
    const generateContent = vi.fn().mockResolvedValue({ text: 'OK' });
    vi.spyOn(geminiClient, 'getGeminiClient').mockReturnValue({ models: { generateContent } });
    const result = await testGeminiConnectivity();
    expect(result.model).toBeDefined();
    expect(result.connected).toBe(true);
    expect(generateContent).toHaveBeenCalledWith({ model: result.model, contents: 'Reply with OK.' });
  });
});
