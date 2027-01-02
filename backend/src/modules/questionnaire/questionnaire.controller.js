import { HTTP_STATUS, asyncHandler, sendSuccess } from '../../shared/index.js';
import {
  advanceQuestionnaire,
  completeQuestionnaire,
  getQuestionnaireOptions,
  startQuestionnaireSession,
  validateQuestionnaireAnswers,
} from './questionnaire.service.js';

export const startQuestionnaireController = asyncHandler(async (req, res) => {
  const result = await startQuestionnaireSession({
    soilReport: req.body.soilReport,
  });
  return sendSuccess(res, result, { statusCode: HTTP_STATUS.OK });
});

export const nextQuestionnaireController = asyncHandler(async (req, res) => {
  const abortController = new AbortController();
  const onClose = () => {
    if (!res.writableEnded) {
      abortController.abort();
    }
  };
  res.on('close', onClose);

  try {
    const result = await advanceQuestionnaire({
      soilReport: req.body.soilReport,
      answers: req.body.answers,
      useAi: req.body.useAi,
      signal: abortController.signal,
    });
    return sendSuccess(res, result, { statusCode: HTTP_STATUS.OK });
  } finally {
    res.off('close', onClose);
  }
});

export const validateQuestionnaireController = asyncHandler(async (req, res) => {
  const result = validateQuestionnaireAnswers({
    answers: req.body.answers,
  });
  return sendSuccess(res, result, { statusCode: HTTP_STATUS.OK });
});

export const completeQuestionnaireController = asyncHandler(async (req, res) => {
  const result = completeQuestionnaire({
    soilReport: req.body.soilReport,
    answers: req.body.answers,
  });
  return sendSuccess(res, result, { statusCode: HTTP_STATUS.OK });
});

export const optionsQuestionnaireController = asyncHandler(async (_req, res) => {
  const result = getQuestionnaireOptions();
  return sendSuccess(res, result, { statusCode: HTTP_STATUS.OK });
});
