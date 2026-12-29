import { ERROR_CODES, HTTP_STATUS, asyncHandler, sendError, sendSuccess } from '../../shared/index.js';
import { extractSoilReport, validateReviewedSoilParameters } from './soil-report.service.js';

export const extractReportController = asyncHandler(async (req, res) => {
  const abortController = new AbortController();
  const onClose = () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  };
  res.on('close', onClose);

  try {
    const { extraction, meta } = await extractSoilReport({
      file: req.file,
      consent: req.body?.consent,
      signal: abortController.signal,
    });

    return sendSuccess(res, extraction, {
      statusCode: HTTP_STATUS.OK,
      meta,
    });
  } finally {
    res.off('close', onClose);
  }
});

export const validateReportController = asyncHandler(async (req, res) => {
  const result = validateReviewedSoilParameters(req.body.parameters);

  if (!result.valid) {
    return sendError(res, {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      code: ERROR_CODES.INVALID_MEASUREMENT,
      message: result.errors[0] || 'Please fix invalid soil measurements before continuing.',
      details: result.errors.map((message) => ({ message })),
    });
  }

  return sendSuccess(res, result, { statusCode: HTTP_STATUS.OK });
});
