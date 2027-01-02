import { describe, it, expect, vi, afterEach } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { envConfig } from '../src/config/index.js';
import * as gemini from '../src/integrations/gemini/gemini.service.js';
import { createAnonymousSession } from '../src/modules/ownership/ownership.service.js';
import { storeTrustedAnalysisHandle } from '../src/modules/reports/services/analysis-handle.service.js';

const endpoint = '/api/recommendations/chat';
const question = 'Explain my soil results';
const original = { hasGeminiKey: envConfig.hasGeminiKey, enableAiExplanations: envConfig.enableAiExplanations };

afterEach(() => {
  Object.assign(envConfig, original);
  vi.restoreAllMocks();
});

async function setup() {
  envConfig.hasGeminiKey = true;
  envConfig.enableAiExplanations = true;
  const provider = vi.spyOn(gemini, 'generateStructuredContent').mockResolvedValue({
    answer: 'Nitrogen is low. Verify the reading with your lab.',
  });
  const { owner, rawToken } = await createAnonymousSession();
  const { analysisId } = await storeTrustedAnalysisHandle({
    ownerId: owner.ownerId,
    recommendation: {
      farmSummary: { crop: 'cotton', location: { state: 'Maharashtra', village: 'PrivateVillage' } },
      soilAnalysis: { classifications: [{ key: 'nitrogen', value: 125, unit: 'kg/ha', classification: 'low' }] },
      status: 'unsupported', actionable: false, warnings: [{ code: 'GUIDELINE_NOT_FOUND' }],
    },
  });
  const ask = (token = rawToken, body = { analysisId, question }) => request(app).post(endpoint)
    .set('x-soilsync-request', '1').set('Cookie', envConfig.sessionCookieName + '=' + token).send(body);
  return { provider, ask, analysisId };
}

describe('Result chat with mocked Gemini', () => {
  it('uses trusted measurements and excludes precise location and owner identifiers', async () => {
    const { provider, ask, analysisId } = await setup();
    const response = await ask().expect(200);
    expect(response.body.data.answer).toContain('Nitrogen');
    const payload = provider.mock.calls[0][0].contents[0].parts[1].text;
    expect(JSON.parse(payload)).toMatchObject({
      question, context: { crop: 'cotton', actionable: false, soil: [{ value: 125 }], warnings: ['GUIDELINE_NOT_FOUND'] },
    });
    expect(payload).not.toContain('PrivateVillage');
    expect(payload).not.toContain(analysisId);
  });

  it('rejects other owners, empty questions and forged context before calling Gemini', async () => {
    const { provider, ask, analysisId } = await setup();
    await ask((await createAnonymousSession()).rawToken).expect(404);
    await ask(undefined, { analysisId, question: ' ' }).expect(400);
    await ask(undefined, { analysisId, question, actionable: true }).expect(400);
    expect(provider).not.toHaveBeenCalled();
  });

  it('includes bounded conversation context and the requested language', async () => {
    const { provider, ask, analysisId } = await setup();
    const history = [{ question, answer: 'Initial explanation.' }];
    const body = { analysisId, question: 'Why?', history, language: 'Marathi' };
    provider.mockResolvedValueOnce({ answer: 'अधिक माहिती '.repeat(160) });
    await ask(undefined, body).expect(200);
    const payload = JSON.parse(provider.mock.calls[0][0].contents[0].parts[1].text);
    expect(payload).toMatchObject({ history, language: 'Marathi' });
    await ask(undefined, { ...body, history: Array(5).fill(history[0]) }).expect(400);
    await ask(undefined, { ...body, language: 'invalid' }).expect(400);
    expect(provider).toHaveBeenCalledTimes(1);
  });

  it.each(['I am Gemini', 'NVIDIA Nemotron', 'Apply 20 kg', 'Use two bags of urea', '<script>', '', 'x'.repeat(4501)])(
    'rejects unverified reply %#', async answer => {
      const { provider, ask } = await setup();
      provider.mockResolvedValueOnce({ answer });
      await ask().expect(422);
    });

  it('returns explicit errors without leaking provider messages or generating mock replies', async () => {
    const { provider, ask } = await setup();
    provider.mockRejectedValueOnce(new Error('private detail'));
    const failure = await ask().expect(503);
    expect(failure.body.error.code).toBe('CHAT_UNAVAILABLE');
    expect(failure.text).not.toContain('private detail');
    envConfig.hasGeminiKey = false;
    const disabled = await ask().expect(503);
    expect(disabled.body.error.code).toBe('CHAT_DISABLED');
    expect(provider).toHaveBeenCalledTimes(1);
  });
});
