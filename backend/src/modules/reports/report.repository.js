import { ReportModel } from './models/report.model.js';
import { REPORT_SORT_OPTIONS } from './report.constants.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function findReportByIdempotencyKey({ ownerId, idempotencyKey }) {
  if (!idempotencyKey) return null;
  return ReportModel.findOne({ ownerId, idempotencyKey }).lean();
}

export async function createReportDocument(payload) {
  const doc = await ReportModel.create(payload);
  return doc.toObject();
}

export async function findReportByOwnerAndId({ ownerId, reportId }) {
  return ReportModel.findOne({ ownerId, reportId }).lean();
}

export async function findReportsByOwnerAndIds({ ownerId, reportIds }) {
  return ReportModel.find({ ownerId, reportId: { $in: reportIds } }).lean();
}

export async function listReportsByOwner({
  ownerId,
  page = 1,
  limit = 10,
  search = '',
  crop = '',
  status = 'all',
  favorite = 'all',
  dateFrom,
  dateTo,
  sort = 'newest',
}) {
  const filter = { ownerId };

  if (crop && crop.toLowerCase() !== 'all') {
    filter['snapshot.farmSummary.crop'] = new RegExp(`^${escapeRegex(crop)}$`, 'i');
  }

  if (status && status !== 'all') {
    filter.recommendationStatus = status;
  }

  if (favorite === 'true') {
    filter.favorite = true;
  } else if (favorite === 'false') {
    filter.favorite = false;
  }

  if (dateFrom || dateTo) {
    filter.analyzedAt = {};
    if (dateFrom) {
      filter.analyzedAt.$gte = new Date(dateFrom);
    }
    if (dateTo) {
      const end = new Date(dateTo);
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
        end.setUTCHours(23, 59, 59, 999);
      }
      filter.analyzedAt.$lte = end;
    }
  }

  if (search) {
    const safePattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { title: safePattern },
      { reportId: safePattern },
      { 'snapshot.farmSummary.crop': safePattern },
      { 'snapshot.farmSummary.location.district': safePattern },
    ];
  }

  const sortSpec = REPORT_SORT_OPTIONS[sort] || REPORT_SORT_OPTIONS.newest;
  const skip = (page - 1) * limit;

  // Project only fields needed for lightweight summary cards/table rows
  const projection = {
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
  };

  const [docs, total] = await Promise.all([
    ReportModel.find(filter, projection)
      .sort(sortSpec)
      .skip(skip)
      .limit(limit)
      .lean(),
    ReportModel.countDocuments(filter),
  ]);

  return { docs, total };
}

export async function updateReportMetadataByOwner({ ownerId, reportId, updates }) {
  return ReportModel.findOneAndUpdate(
    { ownerId, reportId },
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  ).lean();
}

export async function deleteReportByOwner({ ownerId, reportId }) {
  return ReportModel.findOneAndDelete({ ownerId, reportId }).lean();
}
