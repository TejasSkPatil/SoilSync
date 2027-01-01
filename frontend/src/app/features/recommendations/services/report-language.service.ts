import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, shareReplay } from 'rxjs';
import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../models';
import { UnifiedRecommendationResult } from './recommendation-api.service';

type Translations = Map<string, string>;

@Injectable()
export class ReportLanguageService {
  private readonly http = inject(HttpClient);
  // Component-scoped cache, shared only while viewing the same immutable snapshot.
  private readonly translations = new WeakMap<UnifiedRecommendationResult, Map<string, Observable<Translations>>>();

  load(snapshot: UnifiedRecommendationResult, reportId: string | null, language: 'hi' | 'mr') {
    const cache = this.translations.get(snapshot) ?? new Map<string, Observable<Translations>>();
    this.translations.set(snapshot, cache);
    const key = (reportId ?? snapshot.analysisId) + ':' + language;
    const cached = cache.get(key);
    if (cached) return cached;

    const reference = reportId ? { reportId } : { analysisId: snapshot.analysisId };
    const request = this.http.post<ApiResponse<Array<{ source: string; text: string }>>>(
      environment.apiUrl.replace(/\/$/, '') + '/recommendations/translate',
      { ...reference, language },
      { withCredentials: true, headers: { 'x-soilsync-request': '1' } },
    ).pipe(
      map(response => {
        if (!response.success || !response.data) throw new Error('Translation unavailable');
        return new Map(response.data.map(line => [line.source, line.text]));
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    cache.set(key, request);
    return request;
  }
}

// A display projection only. Saving, PDF downloads, chat and calculations use the original.
export function translatedReport(report: UnifiedRecommendationResult, lines: Translations) {
  const explanation = report.explanation;
  const text = (value: string) => lines.get(value) ?? value;
  return {
    ...report,
    explanation: {
      ...explanation,
      summary: text(explanation.summary),
      precautions: (explanation.precautions ?? []).map(text),
      sections: explanation.sections?.map(section => ({ ...section, text: text(section.text) })),
      soilInsights: (explanation.soilInsights ?? []).map(row => ({ ...row, explanation: text(row.explanation) })),
    },
    warnings: (report.warnings ?? []).map(warning => ({ ...warning, message: text(warning.message) })),
    agronomy: {
      ...report.agronomy,
      fertilizers: (report.agronomy.fertilizers ?? []).map(product => ({
        ...product,
        timing: product.timing && text(product.timing),
        reason: product.reason && text(product.reason),
        method: product.method && text(product.method),
      })),
    },
  };
}
