import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ExtractedSampleParameter, ExtractionResponseData } from '../../models/soil.model';
import { SoilReportService } from '../../services';
import { VerifyReportComponent } from './verify-report.component';

describe('Report verification state', () => {
  const nitrogen: ExtractedSampleParameter = {
    key: 'nitrogen',
    displayName: 'N',
    value: 0,
    unit: 'kg/ha',
    originalUnit: 'kg/ha',
    source: 'gemini',
    verificationStatus: 'ambiguous',
    warnings: ['Confirm zero'],
  };
  let page: VerifyReportComponent;
  const field = () => page.editableParams().find((p) => p.key === 'nitrogen')!;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideRouter([])] });
    page = TestBed.createComponent(VerifyReportComponent).componentInstance;
    page.analysisState.setExtractionResult({
      documentType: 'soil_test_report',
      extractionStatus: 'needs_review',
      reportMetadata: {},
      samples: [
        {
          sampleIndex: 1,
          parameters: [nitrogen, { ...nitrogen, value: 20 }],
          missingParameters: [],
          warnings: [],
        },
        {
          sampleIndex: 2,
          parameters: [{ ...nitrogen, value: 15, unit: null, originalUnit: null }],
          missingParameters: [],
          warnings: [],
        },
      ],
    });
    page.ngOnInit();
  });

  it('takes the first duplicate, preserves original zero in the payload and restores the unit', () => {
    expect(field().measurement.value).toBe(0);
    page.onValueChange('nitrogen', '3.5');
    page.onUnitChange('nitrogen', 'ppm');
    expect(field().status).toBe('corrected');
    expect(TestBed.inject(SoilReportService).toValidationPayload([field()])).toEqual([
      { key: 'nitrogen', value: 3.5, unit: 'ppm', originalValue: 0, originalUnit: 'kg/ha' },
    ]);
    page.restoreOriginal('nitrogen');
    expect(field().measurement).toMatchObject({ value: 0, unit: 'kg/ha' });
    expect(page.hasChangedFromOriginal(field())).toBe(false);
  });

  it('preserves missing units and preserves per-sample unsaved edits on sample change', () => {
    page.onValueChange('nitrogen', 99);
    page.confirmedCheckbox.set(true);
    page.selectSample(2);
    expect(page.confirmedCheckbox()).toBe(false);
    expect(field().measurement).toEqual({
      value: 15,
      unit: null,
      originalValue: 15,
      originalUnit: null,
    });
    page.onUnitChange('nitrogen', 'ppm');
    page.restoreOriginal('nitrogen');
    expect(field().measurement.unit).toBeNull();
    page.selectSample(1);
    expect(field().measurement.value).toBe(99);
    page.clearField('nitrogen');
    expect(field().measurement.value).toBeNull();
    page.restoreOriginal('nitrogen');
    expect(field().measurement.value).toBe(0);
  });

  it('retains sample, basis, qualifier and evidence references across review and restoration', () => {
    const data: ExtractionResponseData = {
      schemaVersion: '2.0',
      documentType: 'soil_test_report',
      extractionStatus: 'needs_review',
      reportMetadata: {},
      samples: [
        {
          sampleIndex: 1,
          sampleId: 'sample-1',
          missingParameters: ['potassium'],
          warnings: [],
          parameters: [
            {
              key: 'phosphorus',
              readingId: 'r1',
              sampleId: 'sample-1',
              displayName: 'Phosphorus',
              originalLabel: 'Available P2O5',
              value: 24,
              unit: 'kg/ha',
              source: 'provider_extracted',
              verificationStatus: 'unverified',
              warnings: [],
              laboratoryStatus: 'Low',
              measurement: {
                value: 24,
                originalValue: 24,
                unit: 'kg/ha',
                originalUnit: 'Kg/Ha',
                originalValueText: '<24',
                basis: 'P2O5',
                qualifier: '<',
              },
              evidence: [
                {
                  evidenceId: 'ev1',
                  pageNumber: 1,
                  originalText: 'private cell',
                  origin: 'top-left',
                  coordinateSystem: 'normalized',
                },
              ],
            },
          ],
        },
        {
          sampleIndex: 2,
          sampleId: 'sample-2',
          parameters: [{ ...nitrogen, key: 'potassium', value: 4 }],
          missingParameters: [],
          warnings: [],
        },
      ],
    };
    page.analysisState.setExtractionResult(data);
    page.ngOnInit();
    const get = (key: string) => page.editableParams().find((p) => p.key === key)!;
    expect(get('potassium').measurement.value).toBeNull();
    expect(get('sulphur').measurement.value).toBeNull();
    expect(page.hasChangedFromOriginal(get('phosphorus'))).toBe(false);
    page.onValueChange('phosphorus', 20);
    const [payload] = TestBed.inject(SoilReportService).toValidationPayload([get('phosphorus')]);
    expect(payload).toMatchObject({
      sampleId: 'sample-1',
      readingId: 'r1',
      key: 'phosphorus',
      value: 20,
      unit: 'kg/ha',
      originalValue: 24,
      originalValueText: '<24',
      originalUnit: 'Kg/Ha',
      originalLabel: 'Available P2O5',
      basis: 'P2O5',
      qualifier: '<',
      laboratoryStatus: 'Low',
      evidenceIds: ['ev1'],
    });
    expect(payload).not.toHaveProperty('evidence');
    page.analysisState.updateVerifiedParameters(page.editableParams(), true);
    page.ngOnInit();
    page.restoreOriginal('phosphorus');
    expect(get('phosphorus').measurement).toMatchObject({
      value: 24,
      unit: 'kg/ha',
      originalUnit: 'Kg/Ha',
    });
    page.selectSample(2);
    expect(get('phosphorus').measurement.value).toBeNull();
    expect(get('potassium').measurement.value).toBe(4);
    expect(get('potassium').sampleId).toBe('sample-2');
  });

  it('accepts legacy available readings and excludes recommendation rows', () => {
    page.analysisState.setExtractionResult({
      documentType: 'soil_test_report',
      extractionStatus: 'needs_review',
      reportMetadata: {},
      samples: [
        {
          sampleIndex: 1,
          missingParameters: [],
          warnings: [],
          parameters: [
            { ...nitrogen, measurementType: 'recommended', value: 50 },
            { ...nitrogen, measurementType: 'available', value: 180 },
          ],
        },
      ],
    });
    page.ngOnInit();
    expect(field().measurement.value).toBe(180);
    expect(field().evidence).toBeUndefined();
  });

  it('clears stale fields for an empty extraction and never invents legacy evidence', () => {
    expect(field().evidence).toBeUndefined();
    page.analysisState.setExtractionResult({
      documentType: 'soil_test_report',
      extractionStatus: 'failed',
      reportMetadata: {},
      samples: [],
    });
    expect(page.analysisState.soilParameters()).toEqual([]);
  });

  it('populates categorized groups and additional parameters (Section 29)', () => {
    page.analysisState.setExtractionResult({
      documentType: 'soil_test_report',
      extractionStatus: 'extracted',
      reportMetadata: {},
      samples: [
        {
          sampleIndex: 1,
          sampleLabel: 'Sample A',
          missingParameters: ['potassium'],
          warnings: [],
          parameters: [
            { ...nitrogen, key: 'ph', displayName: 'Soil pH', value: 7.2, unit: 'pH' },
            { ...nitrogen, key: 'nitrogen', value: 245, unit: 'kg/ha' },
            { ...nitrogen, key: 'zinc', value: 0, unit: 'mg/kg' },
          ],
          additionalParameters: [
            {
              key: 'silicon',
              readingId: 'extra-1',
              displayName: 'Silicon',
              originalLabel: 'Silicon',
              value: 12,
              unit: 'mg/kg',
              source: 'provider_extracted',
              verificationStatus: 'unverified',
              warnings: [],
            },
          ],
        },
      ],
    });
    page.ngOnInit();
    expect(page.propertyParams().some((p) => p.key === 'ph' && p.measurement.value === 7.2)).toBe(true);
    expect(page.primaryParams().some((p) => p.key === 'nitrogen' && p.measurement.value === 245)).toBe(true);
    expect(page.micronutrientParams().some((p) => p.key === 'zinc' && p.measurement.value === 0)).toBe(true);
    expect(page.additionalParams()).toHaveLength(1);
    expect(page.additionalParams()[0].originalLabel).toBe('Silicon');

    page.addAdditionalParameter({ originalLabel: 'Nickel', value: '0.4', unit: 'mg/kg' });
    expect(page.additionalParams()).toHaveLength(2);
  });

  it('synchronizes multi-page OCR evidence two-way without altering original evidence (Section 31)', () => {
    page.analysisState.setExtractionResult({
      documentType: 'soil_test_report',
      extractionStatus: 'needs_review',
      reportMetadata: {},
      samples: [
        {
          sampleIndex: 1,
          sampleId: 'sample-1',
          missingParameters: ['calcium'],
          warnings: [],
          parameters: [
            {
              ...nitrogen,
              key: 'nitrogen',
              readingId: 'r-n',
              value: 245,
              unit: 'kg/ha',
              evidence: [
                {
                  evidenceId: 'ev-p2-n',
                  pageNumber: 2,
                  role: 'value',
                  originalText: '245',
                  boundingBox: { x: 0.4, y: 0.3, width: 0.1, height: 0.04 },
                  coordinateSystem: 'normalized',
                  origin: 'top-left',
                },
              ],
            },
            {
              ...nitrogen,
              key: 'copper',
              readingId: 'r-cu',
              displayName: 'Copper',
              value: 0.42,
              unit: 'mg/kg',
              evidence: [
                {
                  evidenceId: 'ev-p3-cu',
                  pageNumber: 3,
                  role: 'value',
                  originalText: '0.42',
                  boundingBox: { x: 0.4, y: 0.6, width: 0.1, height: 0.04 },
                  coordinateSystem: 'normalized',
                  origin: 'top-left',
                },
              ],
            },
          ],
        },
      ],
    });
    page.ngOnInit();

    // Test A: Clicking/focusing Nitrogen navigates viewer to Page 2
    page.onViewSource('r-n');
    expect(page.viewerPage()).toBe(2);
    expect(page.evidenceSelection.selection().evidenceId).toBe('ev-p2-n');

    // Test C: Clicking Copper highlight reveals hidden filter and selects Copper reading
    page.activeFilter.set('missing');
    const cuRegion = page.evidenceSelection.highlightRegions().find((r) => r.evidenceId === 'ev-p3-cu')!;
    page.onDocumentRegionSelected(cuRegion);
    expect(page.activeFilter()).toBe('all');
    expect(page.evidenceSelection.selection().readingId).toBe('r-cu');

    // Test D & E: Editing Nitrogen preserves original 245 evidence; restoring returns 245
    page.onValueChange('nitrogen', 250);
    expect(field().measurement.value).toBe(250);
    expect(field().evidence?.[0]?.originalText).toBe('245');
    page.restoreOriginal('nitrogen');
    expect(field().measurement.value).toBe(245);

    // Test H: Missing parameter has no fabricated evidence
    expect(page.evidenceSelection.hasEvidenceForReading('calcium')).toBe(false);
  });
});
