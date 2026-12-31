import { beforeEach, afterEach, vi } from 'vitest';
import { FIELD_SECTIONS } from '../../src/integrations/gemini/prompts/field-plan.prompt.js';
import { envConfig } from '../../src/config/index.js';
import * as gemini from '../../src/integrations/gemini/gemini.service.js';

export const mockPlan = {
  summary: 'Synthetic test response for field review.',
  fertilizers: [{ product: 'Test product', grade: 'Test grade', timing: 'Test stage', method: 'Test method', reason: 'Test reason', kgPerHectare: 100 }],
  sections: Object.fromEntries(Object.keys(FIELD_SECTIONS).map(key => [key, 'Test guidance for ' + key])),
  soilInsights: ['ph', 'nitrogen', 'phosphorus', 'potassium'].map(key => ({ key, explanation: 'Test ' + key })),
  precautions: ['Verify field conditions.'],
};

const original = { hasGeminiKey: envConfig.hasGeminiKey, enableAiExplanations: envConfig.enableAiExplanations };
beforeEach(() => {
  envConfig.hasGeminiKey = true;
  envConfig.enableAiExplanations = true;
  vi.spyOn(gemini, 'generateStructuredContent').mockImplementation(async ({ contents }) => {
    const context = JSON.parse(contents[0].parts[1].text);
    return { ...mockPlan, soilInsights: context.soil.verifiedParameters.map(({ key }) => ({
      key, explanation: 'Test interpretation of ' + key,
    })) };
  });
});
afterEach(() => {
  Object.assign(envConfig, original);
  vi.restoreAllMocks();
});
