import { HTTP_STATUS, asyncHandler, sendSuccess } from '../../shared/index.js';
import {
  generateSavedReportPdf,
} from '../documents/document.service.js';
import {
  compareOwnedReports,
  deleteOwnedReport,
  getOwnedReportDetail,
  listOwnerReports,
  saveReportFromTrustedAnalysis,
  updateOwnedReportMetadata,
} from './report.service.js';

export const createReportController = asyncHandler(async (req, res) => {
  const { analysisId, title, idempotencyKey } = req.body;
  const data = await saveReportFromTrustedAnalysis({
    ownerId: req.owner.ownerId,
    ownerType: req.owner.ownerType,
    analysisId,
    title,
    idempotencyKey,
  });

  return sendSuccess(res, data, {
    statusCode: data.duplicate ? HTTP_STATUS.OK : HTTP_STATUS.CREATED,
  });
});

export const listReportsController = asyncHandler(async (req, res) => {
  const data = await listOwnerReports({
    ownerId: req.owner.ownerId,
    query: req.validatedQuery || req.query,
  });

  return sendSuccess(res, data);
});

export const getReportByIdController = asyncHandler(async (req, res) => {
  const data = await getOwnedReportDetail({
    ownerId: req.owner.ownerId,
    reportId: req.params.reportId,
  });

  return sendSuccess(res, data);
});

export const updateReportMetadataController = asyncHandler(async (req, res) => {
  const data = await updateOwnedReportMetadata({
    ownerId: req.owner.ownerId,
    reportId: req.params.reportId,
    updates: req.body,
  });

  return sendSuccess(res, data);
});

export const deleteReportController = asyncHandler(async (req, res) => {
  const data = await deleteOwnedReport({
    ownerId: req.owner.ownerId,
    reportId: req.params.reportId,
  });

  return sendSuccess(res, data);
});

export const compareReportsController = asyncHandler(async (req, res) => {
  const data = await compareOwnedReports({
    ownerId: req.owner.ownerId,
    reportIds: req.body.reportIds,
  });

  return sendSuccess(res, data);
});

function sendPdfResponse(res, { buffer, filename, inline }) {
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `${inline ? 'inline' : 'attachment'}; filename="${filename}"`
  );
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.status(HTTP_STATUS.OK).send(buffer);
}

export const downloadReportPdfController = asyncHandler(async (req, res) => {
  const pdf = await generateSavedReportPdf({
    ownerId: req.owner.ownerId,
    reportId: req.params.reportId,
  });
  return sendPdfResponse(res, { ...pdf, inline: false });
});

export const previewReportPdfController = asyncHandler(async (req, res) => {
  const pdf = await generateSavedReportPdf({
    ownerId: req.owner.ownerId,
    reportId: req.params.reportId,
  });
  return sendPdfResponse(res, { ...pdf, inline: true });
});
