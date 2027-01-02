import { afterEach, expect, it, vi } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { envConfig } from '../../src/config/index.js';
import * as gemini from '../../src/integrations/gemini/gemini.service.js';
import { createAnonymousSession } from '../../src/modules/ownership/ownership.service.js';
import { storeTrustedAnalysisHandle } from '../../src/modules/reports/services/analysis-handle.service.js';
import * as reports from '../../src/modules/reports/report.service.js';

const original = { hasGeminiKey: envConfig.hasGeminiKey, enableAiExplanations: envConfig.enableAiExplanations };
afterEach(() => {
  Object.assign(envConfig, original);
  vi.restoreAllMocks();
});

async function setup() {
  Object.assign(envConfig, { hasGeminiKey: true, enableAiExplanations: true });
  const provider = vi.spyOn(gemini, 'generateStructuredContent').mockResolvedValue(['नत्र ⟦0⟧ आहे.']);
  const { owner, rawToken } = await createAnonymousSession();
  const snapshot = {
    chatContext: { district: 'PrivateLocation' },
    explanation: { summary: 'Nitrogen is 245 kg/ha.' },
    agronomy: { fertilizers: [{ grade: '46-0-0', totalFieldKg: 32 }] },
  };
  const { analysisId } = await storeTrustedAnalysisHandle({ ownerId: owner.ownerId, recommendation: snapshot });
  const send = (body = { analysisId, language: 'mr' }, token = rawToken) =>
    request(app).post('/api/recommendations/translate')
      .set('x-soilsync-request', '1').set('Cookie', envConfig.sessionCookieName + '=' + token).send(body);
  return { send, snapshot, provider, analysisId, owner };
}

it('translates only authorized prose and restores the original measurement', async () => {
  const { send, snapshot, provider } = await setup();
  const response = await send().expect(200);
  expect(response.body.data).toEqual([{ source: snapshot.explanation.summary, text: 'नत्र 245 kg/ha आहे.' }]);
  expect(JSON.stringify(provider.mock.calls)).not.toMatch(/PrivateLocation|245|46-0-0/);
  expect(snapshot.explanation.summary).toBe('Nitrogen is 245 kg/ha.');
});

it('loads a saved snapshot scoped to the signed-in owner', async () => {
  const { send, snapshot, owner, provider } = await setup();
  const lookup = vi.spyOn(reports, 'getOwnedReportDetail').mockResolvedValue({ snapshot });
  provider.mockResolvedValue(['नाइट्रोजन ⟦0⟧ है।']);
  const reportId = 'SS-2027-ABC123';
  await send({ reportId, language: 'hi' }).expect(200);
  expect(lookup).toHaveBeenCalledWith({ ownerId: owner.ownerId, reportId });
});

it('rejects untrusted text, unsupported languages and other owners before translation', async () => {
  const { send, analysisId, provider } = await setup();
  await send({ analysisId, language: 'mr', text: 'Forged' }).expect(400);
  await send({ analysisId, language: 'es' }).expect(400);
  await send(undefined, (await createAnonymousSession()).rawToken).expect(404);
  expect(provider).not.toHaveBeenCalled();
});

it.each(['नत्र 250 kg/ha', 'नत्र ⟦0⟧ १०', 'नत्र ⟦1⟧', 'नत्र ⟦0⟧ ⟦0⟧', 'नत्र'])(
  'rejects changed or missing measurements in %s', async answer => {
    const { send, provider } = await setup();
    provider.mockResolvedValue([answer]);
    await send().expect(503);
  });
