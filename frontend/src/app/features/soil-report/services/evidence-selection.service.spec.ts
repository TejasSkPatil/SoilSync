import { describe, expect, it } from 'vitest';
import { SoilParameter } from '../../../models';
import { EvidenceSelectionService } from './evidence-selection.service';

function makeParam(overrides: Partial<SoilParameter>): SoilParameter {
  return {
    key: 'nitrogen',
    label: 'Nitrogen',
    category: 'primary',
    measurement: { value: 245, unit: 'kg/ha', originalValue: 245, originalUnit: 'kg/ha' },
    status: 'extracted',
    allowedUnits: ['kg/ha'],
    helperText: '',
    ...overrides,
  };
}

describe('Phase 12.6 EvidenceSelectionService', () => {
  it('supports two-way selection between chemical fields and document evidence regions', () => {
    const service = new EvidenceSelectionService();
    const params: SoilParameter[] = [
      makeParam({
        key: 'nitrogen',
        readingId: 'r-n',
        sampleId: 'sample-1',
        evidence: [
          {
            evidenceId: 'ev-n-label',
            pageNumber: 2,
            role: 'name',
            originalText: 'Available N',
            boundingBox: { x: 0.1, y: 0.2, width: 0.2, height: 0.04 },
            coordinateSystem: 'normalized',
            origin: 'top-left',
          },
          {
            evidenceId: 'ev-n-val',
            pageNumber: 2,
            role: 'value',
            originalText: '245',
            boundingBox: { x: 0.4, y: 0.2, width: 0.1, height: 0.04 },
            coordinateSystem: 'normalized',
            origin: 'top-left',
          },
        ],
      }),
      makeParam({
        key: 'zinc',
        label: 'Zinc',
        readingId: 'r-zn',
        sampleId: 'sample-1',
        evidence: [
          {
            evidenceId: 'ev-zn-val',
            pageNumber: 3,
            role: 'value',
            originalText: '0.65',
            boundingBox: { x: 0.4, y: 0.5, width: 0.1, height: 0.04 },
            coordinateSystem: 'normalized',
            origin: 'top-left',
          },
        ],
      }),
    ];

    service.indexParameters(params, 'sample-1');
    expect(service.highlightRegions()).toHaveLength(3);

    // Field -> Document prefers value role and navigates to page 2
    const selectedN = service.selectFromField('r-n');
    expect(selectedN?.evidenceId).toBe('ev-n-val');
    expect(service.selection().pageNumber).toBe(2);

    // Document -> Field updates active readingId and page 3
    const selectedZn = service.selectFromDocument('ev-zn-val');
    expect(selectedZn?.readingId).toBe('r-zn');
    expect(service.selection().readingId).toBe('r-zn');
    expect(service.selection().pageNumber).toBe(3);

    // Switching samples clears stale selection
    service.indexParameters([], 'sample-2');
    expect(service.selection().readingId).toBeNull();
    expect(service.selection().evidenceId).toBeNull();
  });
});
