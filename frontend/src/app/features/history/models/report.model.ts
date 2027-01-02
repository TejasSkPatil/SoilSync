import { UnifiedRecommendationResult } from '../../recommendations/services/recommendation-api.service';

export interface SavedReportSummary {
  reportId: string;
  title: string;
  favorite: boolean;
  reportType: 'soil_analysis';
  recommendationStatus: UnifiedRecommendationResult['status'] | string;
  actionable: boolean;
  crop: string;
  season: string | null;
  areaLabel: string;
  locationLabel: string;
  analyzedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  schemaVersion: string;
}

export interface SavedReportDetail {
  reportId: string;
  title: string;
  favorite: boolean;
  reportType: 'soil_analysis';
  recommendationStatus: string;
  schemaVersion: string;
  analyzedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  versions: Record<string, string | null>;
  snapshot: UnifiedRecommendationResult;
}

export interface ReportListResponse {
  reports: SavedReportSummary[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ReportQueryFilter {
  page?: number;
  limit?: number;
  search?: string;
  crop?: string;
  status?: string;
  favorite?: 'all' | 'true' | 'false';
  dateFrom?: string;
  dateTo?: string;
  sort?: 'newest' | 'oldest' | 'crop' | 'title' | 'updated';
}

export interface ReportComparisonRow {
  key: string;
  label: string;
  valueA: number | null;
  unitA: string | null;
  valueB: number | null;
  unitB: string | null;
  comparable: boolean;
  difference: number | null;
  percentChange: number | null;
  incompatibilityReason: string | null;
}

export interface ReportComparisonResult {
  reports: Array<{
    reportId: string;
    title: string;
    crop: string | null;
    location: { state?: string | null; district?: string | null; village?: string | null } | null;
    analyzedAt: string | null;
  }>;
  limitations: string[];
  rows: ReportComparisonRow[];
  advisory: string;
}
