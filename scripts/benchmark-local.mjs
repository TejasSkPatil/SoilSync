import { performance } from 'perf_hooks';
import app from '../backend/src/app.js';
import { FIELD_SECTIONS } from '../backend/src/integrations/gemini/prompts/field-plan.prompt.js';
import { buildFieldResult } from '../backend/src/modules/recommendations/recommendation-orchestrator.js';
import { generateSoilReportPdfBuffer } from '../backend/src/modules/documents/providers/pdf.provider.js';

const syntheticContext = {
  crop: { type: 'maize', stage: 'pre_sowing' },
  farm: {
    area: { value: 2.5, unit: 'acres' },
    location: { state: 'Maharashtra', district: 'Pune', village: 'Sample' },
    season: 'kharif',
  },
  irrigation: { method: 'drip', waterAvailability: 'adequate' },
  soil: {
    selectedSampleIndex: 1,
    verifiedParameters: [
      { key: 'nitrogen', value: 210, unit: 'kg/ha' },
      { key: 'phosphorus', value: 18, unit: 'kg/ha' },
      { key: 'potassium', value: 190, unit: 'kg/ha' },
      { key: 'ph', value: 6.8, unit: 'pH' },
    ],
  },
  previousFertilizer: { applied: false, products: [] },
  organicManure: { applied: false, materials: [] },
  dataQuality: { questionnaireComplete: true },
};

function stats(samples) {
  const sorted = [...samples].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
  return {
    samples: sorted.length,
    medianMs: Number(median.toFixed(2)),
    p95Ms: Number(p95.toFixed(2)),
  };
}

async function measureAsync(iterations, fn) {
  const times = [];
  for (let i = 0; i < iterations; i += 1) {
    const start = performance.now();
    await fn();
    times.push(performance.now() - start);
  }
  return stats(times);
}

const server = await new Promise((resolve) => {
  const s = app.listen(0, '127.0.0.1', () => resolve(s));
});
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}`;

const healthStats = await measureAsync(10, async () => {
  const res = await fetch(`${baseUrl}/api/health/live`);
  await res.json();
});
server.close();
const sample = { summary: 'Synthetic benchmark only.', sections: Object.fromEntries(Object.keys(FIELD_SECTIONS).map(key => [key, 'Illustrative section only.'])),
  soilInsights: syntheticContext.soil.verifiedParameters.map(({ key }) => ({ key, explanation: 'Synthetic reading.' })),
  fertilizers: [], precautions: [] };
const rec = buildFieldResult(syntheticContext, sample);
const orchestrationStats = await measureAsync(10, () => buildFieldResult(syntheticContext, sample));
const pdfStats = await measureAsync(5, () =>
  generateSoilReportPdfBuffer({
    reportId: 'SS-BENCH-0001',
    title: 'Benchmark Report',
    analyzedAt: new Date().toISOString(),
    snapshot: rec,
    isDemo: true,
  })
);

console.log(
  JSON.stringify(
    {
      environment: `node ${process.version} (${process.platform})`,
      healthLive: healthStats,
      fieldResultFormatting: orchestrationStats,
      pdfGeneration: pdfStats,
    },
    null,
    2
  )
);
