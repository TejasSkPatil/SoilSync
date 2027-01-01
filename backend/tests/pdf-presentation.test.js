import { expect, it, vi } from 'vitest';
import PDFDocument from 'pdfkit';
import { renderSoilAnalysisPdfBuffer } from '../src/modules/documents/templates/soil-analysis-report/report-template.js';

it('keeps readings, references and review guidance without printing legacy model metadata', async () => {
  const text = vi.spyOn(PDFDocument.prototype, 'text');
  try {
    const buffer = await renderSoilAnalysisPdfBuffer({
      snapshot: {
        status: 'experimental',
        farmSummary: { crop: 'Maize', area: { value: 2, unit: 'acre' } },
        provenance: { selectionSource: 'gemini', geminiModel: 'gemini-2.5-flash' },
        explanation: { source: 'gemini', promptVersion: 'field-plan-v2', summary: 'Review soil pH.' },
        soilAnalysis: { measurements: [{ key: 'ph', value: 7, source: 'gemini' }] },
        references: [{ publisher: 'Lab', title: 'Soil test guide' }],
      },
    });
    expect(buffer.subarray(0, 5).toString()).toBe('%PDF-');
    const printed = text.mock.calls.map(([value]) => value).join(' ');
    expect(printed).toContain('Review soil pH.');
    expect(printed).toContain('Soil test guide');
    expect(printed).toContain('local agronomist');
    expect(printed).not.toMatch(/gemini|nemotron|\bAI\b|prompt version|calculation provenance|field-plan-v2/i);
  } finally {
    text.mockRestore();
  }
});
