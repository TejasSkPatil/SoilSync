import { QUESTION_BANK, QUESTION_BANK_MAP } from '../question-bank/index.js';
import { QUESTIONNAIRE_SCHEMA_VERSION } from '../questionnaire.constants.js';
import {
  isQuestionEligible,
  pruneObsoleteAnswers,
  toAnswerMap,
} from '../rules/dependency-rules.js';
import { selectOptionalQuestionsWithAi } from './questionnaire-ai.service.js';

function isAnswered(answer) {
  if (!answer) return false;
  if (answer.isUnknown) return true;
  if (answer.value === null || answer.value === undefined || answer.value === '') return false;
  if (Array.isArray(answer.value) && answer.value.length === 0) return false;
  return true;
}

export function computeQuestionnaireProgress(answerMap, soilReport = null) {
  const eligible = QUESTION_BANK.filter((q) => isQuestionEligible(q, answerMap, soilReport));
  const answeredCount = eligible.filter((q) => isAnswered(answerMap.get(q.id))).length;
  const remainingRequired = eligible.filter(
    (q) => q.required && !isAnswered(answerMap.get(q.id))
  ).length;

  // Estimate a concise 8-12 question flow rather than every optional question in the bank
  const requiredTotal = eligible.filter((q) => q.required).length;
  const estimatedTotal = Math.max(answeredCount + remainingRequired, Math.min(requiredTotal + 3, eligible.length));

  return {
    answered: answeredCount,
    remainingRequired,
    estimatedTotal,
  };
}

export async function getNextQuestionnaireStep({
  soilReport = null,
  answers = [],
  useAi = true,
  signal,
}) {
  const { activeAnswers, removedQuestionIds } = pruneObsoleteAnswers(
    answers,
    QUESTION_BANK_MAP,
    soilReport
  );
  const answerMap = toAnswerMap(activeAnswers);

  const eligibleQuestions = QUESTION_BANK
    .filter((q) => isQuestionEligible(q, answerMap, soilReport))
    .sort((a, b) => a.priority - b.priority);

  const unansweredRequired = eligibleQuestions.filter(
    (q) => q.required && !isAnswered(answerMap.get(q.id))
  );

  let currentQuestion = null;
  let selectionSource = 'rules';
  let aiFallbackNotice = null;

  if (unansweredRequired.length > 0) {
    currentQuestion = unansweredRequired[0];
  } else {
    const unansweredOptional = eligibleQuestions.filter(
      (q) => !q.required && !isAnswered(answerMap.get(q.id))
    );

    if (unansweredOptional.length > 0) {
      if (useAi) {
        const aiSelection = await selectOptionalQuestionsWithAi({
          soilReport,
          answerMap,
          eligibleOptionalQuestions: unansweredOptional,
          signal,
        });

        selectionSource = aiSelection.source;
        aiFallbackNotice = aiSelection.fallbackNotice;

        if (aiSelection.selected.length > 0) {
          const topAi = aiSelection.selected[0];
          const matched = QUESTION_BANK_MAP.get(topAi.questionId);
          if (matched) {
            currentQuestion = {
              ...matched,
              whyAsking: topAi.reason || matched.whyAsking,
            };
          }
        }
      }

      if (!currentQuestion) {
        // Deterministic fallback: pick top priority contextual optional questions (up to 2)
        const deterministicOptional = unansweredOptional.slice(0, 2);
        currentQuestion = deterministicOptional[0] ?? null;
      }
    }
  }

  const progress = computeQuestionnaireProgress(answerMap, soilReport);
  const complete = progress.remainingRequired === 0 && currentQuestion === null;

  return {
    schemaVersion: QUESTIONNAIRE_SCHEMA_VERSION,
    currentQuestion,
    activeAnswers,
    removedQuestionIds,
    progress,
    selectionSource,
    aiFallbackNotice,
    complete,
  };
}
