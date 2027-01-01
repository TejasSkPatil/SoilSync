import { describe, expect, it, vi } from 'vitest';
import {
  getGeminiLanguageInstruction,
  resolveLanguageCode,
} from '../../src/shared/localization/language.config.js';
import { getPdfLabels } from '../../src/shared/localization/pdf-labels.js';
import { generateApprovedPlanExplanation } from '../../src/modules/recommendations/services/explanation.service.js';
import { createVerifiedSoilSnapshot } from '../../src/modules/recommendations/services/verified-snapshot.service.js';
import { envConfig } from '../../src/config/index.js';

describe('Phase 16 Backend Localization, Multilingual AI & PDF Labels', () => {
  it('resolves en, hi, mr codes with English fallback for unsupported codes', () => {
    expect(resolveLanguageCode('hi-IN')).toBe('hi');
    expect(resolveLanguageCode('mr')).toBe('mr');
    expect(resolveLanguageCode('fr')).toBe('en');
    expect(getGeminiLanguageInstruction('mr')).toContain('Marathi');
    expect(getGeminiLanguageInstruction('hi')).toContain('Hindi');
  });

  it('provides localized PDF headings without mutating numeric agronomy data', () => {
    expect(getPdfLabels('en').reportTitle).toContain('SoilSync');
    expect(getPdfLabels('hi').soilMeasurements).toContain('सत्यापित');
    expect(getPdfLabels('mr').fertilizers).toContain('शिफारस');
  });

  it('passes explicit outputLanguage to Gemini and falls back deterministically in hi/mr', async () => {
    const snapshot = createVerifiedSoilSnapshot({
      verifiedParameters: [{ key: 'nitrogen', value: 245, unit: 'kg/ha' }],
    });
    const agronomyPlan = {
      fertilizers: [
        {
          productId: 'urea-46-0-0',
          fertilizerName: 'Urea',
          grade: '46-0-0',
          kgPerHectare: 100,
          totalFieldKg: 40.47,
          compositionPercent: { N: 46 },
          restrictions: [],
        },
      ],
      warnings: [],
      missingInformation: [],
    };
    const farmingContext = { crop: { type: 'maize' }, farm: { season: 'kharif' } };

    const origKey = envConfig.hasGeminiKey;
    const origExplain = envConfig.enableAiExplanations;
    envConfig.hasGeminiKey = false;
    envConfig.enableAiExplanations = false;

    try {
      const mrFallback = await generateApprovedPlanExplanation({
        verifiedSnapshot: snapshot,
        farmingContext,
        agronomyPlan,
        language: 'mr',
      });
      expect(mrFallback.source).toBe('deterministic_fallback');
      expect(mrFallback.language).toBe('mr');
      expect(mrFallback.summary).toContain('माती');

      envConfig.hasGeminiKey = true;
      envConfig.enableAiExplanations = true;
      const explainMock = vi.fn().mockResolvedValue({
        summary: 'यूरिया की सिफारिश की गई है।',
        soilInsights: [],
        productExplanations: [],
        irrigationGuidance: [],
        soilImprovementGuidance: [],
        importantWarnings: [],
        nextSteps: [],
      });

      const hiRes = await generateApprovedPlanExplanation({
        verifiedSnapshot: snapshot,
        farmingContext,
        agronomyPlan,
        language: 'hi',
        explainFn: explainMock,
      });

      expect(hiRes.source).toBe('gemini');
      expect(hiRes.language).toBe('hi');
      const sentPayload = JSON.parse(explainMock.mock.calls[0][0].contents[0].parts[1].text);
      expect(sentPayload.outputLanguage).toBe('Hindi using Devanagari script');
    } finally {
      envConfig.hasGeminiKey = origKey;
      envConfig.enableAiExplanations = origExplain;
    }
  });
});
