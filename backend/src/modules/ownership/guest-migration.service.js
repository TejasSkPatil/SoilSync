import { AnalysisHandleModel } from '../reports/models/analysis-handle.model.js';
import { ReportModel } from '../reports/models/report.model.js';
import { mapReportToSummary } from '../reports/report.mapper.js';
import { isDatabaseConnected } from './ownership.service.js';

export async function getEligibleGuestReports({ guestOwnerId }) {
  if (!guestOwnerId || !isDatabaseConnected()) {
    return { count: 0, reports: [] };
  }

  const docs = await ReportModel.find(
    { ownerId: guestOwnerId, ownerType: 'anonymous' },
    {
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
    }
  )
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return {
    count: docs.length,
    reports: docs.map(mapReportToSummary),
  };
}

export async function migrateGuestReportsToUser({ guestOwnerId, userId }) {
  if (!guestOwnerId || !userId || !isDatabaseConnected()) {
    return { migratedCount: 0 };
  }

  const [reportRes] = await Promise.all([
    ReportModel.updateMany(
      { ownerId: guestOwnerId, ownerType: 'anonymous' },
      { $set: { ownerId: userId, ownerType: 'user' } }
    ),
    AnalysisHandleModel.updateMany(
      { ownerId: guestOwnerId },
      { $set: { ownerId: userId } }
    ),
  ]);

  return {
    migratedCount: reportRes?.modifiedCount ?? 0,
  };
}
