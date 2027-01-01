import { HTTP_STATUS, asyncHandler } from '../../shared/index.js';
import { generateAnalysisPdf } from './document.service.js';

export const generateAnalysisPdfController = asyncHandler(async (req, res) => {
  const { analysisId } = req.body;
  const language = req.query?.lang || req.body?.language || 'en';
  const { buffer, filename } = await generateAnalysisPdf({
    ownerId: req.owner.ownerId,
    analysisId,
    language,
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  return res.status(HTTP_STATUS.OK).send(buffer);
});
