import { Injectable, computed, signal } from '@angular/core';
import { SoilParameter, SourceEvidence } from '../../../models';
import { isValidNormalizedBox } from '../utils/coordinate-transform.util';
import {
  EvidenceSelectionState,
  HighlightRegion,
  HighlightVisualState,
  SelectionOrigin,
} from '../models/document-viewer.model';

function mapParamStateToHighlightState(param: SoilParameter): HighlightVisualState {
  if (param.status === 'invalid') return 'invalid';
  if (param.status === 'needs_review' || param.status === 'ambiguous' || param.status === 'unreadable') {
    return 'needs_review';
  }
  if (param.status === 'corrected') return 'corrected';
  return 'extracted';
}

function buildEvidenceAriaLabel(param: SoilParameter, ev: SourceEvidence): string {
  const valText = param.measurement.value ?? ev.originalText ?? 'missing';
  const unitText = param.measurement.unit ? ` ${param.measurement.unit}` : '';
  return `View source for ${param.label}, ${valText}${unitText}, page ${ev.pageNumber}`;
}

@Injectable({
  providedIn: 'root',
})
export class EvidenceSelectionService {
  private readonly paramsSignal = signal<SoilParameter[]>([]);
  private readonly selectionSignal = signal<EvidenceSelectionState>({
    sampleId: null,
    readingId: null,
    evidenceId: null,
    pageNumber: 1,
    origin: null,
  });

  readonly selection = this.selectionSignal.asReadonly();

  readonly highlightRegions = computed<HighlightRegion[]>(() => {
    const regions: HighlightRegion[] = [];
    for (const param of this.paramsSignal()) {
      const readingId = param.readingId || param.key;
      const baseState = mapParamStateToHighlightState(param);
      for (const ev of param.evidence ?? []) {
        if (!ev.pageNumber || ev.pageNumber < 1 || !isValidNormalizedBox(ev.boundingBox)) {
          continue;
        }
        regions.push({
          id: ev.evidenceId,
          evidenceId: ev.evidenceId,
          readingId,
          sampleId: param.sampleId,
          parameterKey: param.key,
          parameterLabel: param.label,
          role: ev.role || 'value',
          pageNumber: ev.pageNumber,
          boundingBox: ev.boundingBox,
          rotation: ev.rotation ?? 0,
          state: baseState,
          originalText: ev.originalText ?? param.rawValue ?? null,
          ocrConfidence: ev.ocrConfidence ?? null,
          ariaLabel: buildEvidenceAriaLabel(param, ev),
        });
      }
    }
    return regions;
  });

  readonly regionsByReadingId = computed(() => {
    const map = new Map<string, HighlightRegion[]>();
    for (const region of this.highlightRegions()) {
      const list = map.get(region.readingId) ?? [];
      list.push(region);
      map.set(region.readingId, list);
    }
    return map;
  });

  readonly regionByEvidenceId = computed(() => {
    return new Map(this.highlightRegions().map((r) => [r.evidenceId, r]));
  });

  indexParameters(parameters: SoilParameter[], sampleId: string | null): void {
    this.paramsSignal.set(parameters);
    const current = this.selectionSignal();
    if (current.sampleId !== sampleId) {
      this.selectionSignal.set({
        sampleId,
        readingId: null,
        evidenceId: null,
        pageNumber: 1,
        origin: 'sample_switch',
      });
    }
  }

  hasEvidenceForReading(readingId: string): boolean {
    return (this.regionsByReadingId().get(readingId)?.length ?? 0) > 0;
  }

  selectFromField(
    readingId: string,
    origin: SelectionOrigin = 'field',
    explicitEvidenceId?: string,
  ): HighlightRegion | null {
    const list = this.regionsByReadingId().get(readingId);
    if (!list || list.length === 0) {
      return null;
    }
    const target =
      (explicitEvidenceId && list.find((r) => r.evidenceId === explicitEvidenceId)) ||
      list.find((r) => r.role === 'value') ||
      list[0];

    const current = this.selectionSignal();
    if (
      current.readingId === target.readingId &&
      current.evidenceId === target.evidenceId &&
      current.pageNumber === target.pageNumber &&
      current.origin === origin
    ) {
      return target;
    }

    this.selectionSignal.set({
      sampleId: current.sampleId,
      readingId: target.readingId,
      evidenceId: target.evidenceId,
      pageNumber: target.pageNumber,
      origin,
    });
    return target;
  }

  selectFromDocument(evidenceId: string): HighlightRegion | null {
    const target = this.regionByEvidenceId().get(evidenceId);
    if (!target) return null;

    const current = this.selectionSignal();
    this.selectionSignal.set({
      sampleId: current.sampleId,
      readingId: target.readingId,
      evidenceId: target.evidenceId,
      pageNumber: target.pageNumber,
      origin: 'document',
    });
    return target;
  }

  setPage(pageNumber: number): void {
    const safePage = Math.max(1, Math.floor(pageNumber));
    this.selectionSignal.update((curr) => ({ ...curr, pageNumber: safePage }));
  }

  clearSelection(): void {
    this.selectionSignal.update((curr) => ({
      ...curr,
      readingId: null,
      evidenceId: null,
      origin: null,
    }));
  }
}
