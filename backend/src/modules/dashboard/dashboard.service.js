import { ReportModel } from '../reports/models/report.model.js';
import { mapReportToSummary } from '../reports/report.mapper.js';

export async function getDashboardSummary(userId) {
  const baseFilter = { ownerId: userId };

  const [
    totalReports,
    completedReports,
    favoriteReports,
    reportsNeedingReview,
    recentDocs,
    cropDocs,
  ] = await Promise.all([
    ReportModel.countDocuments(baseFilter),
    ReportModel.countDocuments({ ...baseFilter, recommendationStatus: 'ready' }),
    ReportModel.countDocuments({ ...baseFilter, favorite: true }),
    ReportModel.countDocuments({
      ...baseFilter,
      recommendationStatus: { $in: ['needs_review', 'incomplete', 'unsupported'] },
    }),
    ReportModel.find(baseFilter, {
      reportId: 1,
      title: 1,
      favorite: 1,
      reportType: 1,
      recommendationStatus: 1,
      schemaVersion: 1,
      analyzedAt: 1,
      createdAt: 1,
      updatedAt: 1,
      'snapshot.actionable': 1,
      'snapshot.farmSummary': 1,
    })
      .sort({ createdAt: -1, _id: -1 })
      .limit(5)
      .lean(),
    ReportModel.distinct('snapshot.farmSummary.crop', baseFilter),
  ]);

  return {
    statistics: {
      totalReports,
      completedReports,
      favoriteReports,
      reportsNeedingReview,
    },
    recentReports: recentDocs.map(mapReportToSummary),
    recentCrops: cropDocs.filter(Boolean).slice(0, 8),
  };
}
