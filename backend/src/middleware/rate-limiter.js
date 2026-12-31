import rateLimit from 'express-rate-limit';
import { ERROR_CODES, HTTP_STATUS } from '../shared/index.js';

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    return res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
      success: false,
      error: {
        code: ERROR_CODES.RATE_LIMITED,
        message: 'Too many requests, please try again later.',
      },
    });
  },
});

function createAiLimiter(message) {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      return res.status(HTTP_STATUS.TOO_MANY_REQUESTS).json({
        success: false,
        error: {
          code: ERROR_CODES.AI_RATE_LIMITED,
          message,
        },
      });
    },
  });
}

export const extractionLimiter = createAiLimiter('Too many report extraction requests. Please wait a few minutes and try again.');
export const chatLimiter = createAiLimiter('Too many questions. Please wait a few minutes and try again.');
