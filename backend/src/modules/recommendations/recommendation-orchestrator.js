import { envConfig, logger } from '../../config/index.js';
import { requestMlPrediction } from '../../integrations/ml/ml.service.js';
import { runAgronomicCalculation } from '../agronomy/engine/calculation-engine.js';
import { AGRONOMY_ENGINE_VERSION } from '../agronomy/agronomy.constants.js';
import { mapFarmingContextToMlFeatures } from './services/feature-mapping.service.js';
import { resolveMlAndAgronomyConflicts } from './services/conflict-resolution.service.js';
import { generateFarmerExplanation } from './services/explanation.service.js';

export async function generateUnifiedRecommendation(
  farmingContext,
  { bagWeightKg = null, customRegistry, signal, requestId } = {}
) {
  const startedAt = Date.now();

  // 1. ML Feature Mapping & Eligibility + Non-blocking Inference
  let mlFeatureCheck = mapFarmingContextToMlFeatures(farmingContext);
  let mlResult = {
    predictionStatus: mlFeatureCheck.status,
    modelVersion: null,
    predictedCategory: null,
    candidates: [],
    warnings: mlFeatureCheck.warnings,
  };

  if (!envConfig.enableMlAssistance) {
    mlResult = {
      predictionStatus: 'disabled',
      modelVersion: null,
      predictedCategory: null,
      candidates: [],
      warnings: ['ML assistance is disabled by configuration.'],
    };
  } else if (mlFeatureCheck.eligible) {
    mlResult = await requestMlPrediction(mlFeatureCheck.features, {
      externalSignal: signal,
    });
  }

  // 2. Authoritative Phase 6 Agronomy Calculation Engine
  const agronomyResult = runAgronomicCalculation(farmingContext, {
    customRegistry,
    bagWeightKg,
  });

  // 3. Conflict Resolution & Decision Trace
  const conflictResolution = resolveMlAndAgronomyConflicts({
    mlResult,
    agronomyResult,
  });

  // 4. Gemini Farmer-Friendly Explanation (with Deterministic Fallback)
  const explanation = await generateFarmerExplanation({
    farmingContext,
    agronomyResult,
    signal,
  });

  const requiredActions = [];
  if (!agronomyResult.actionable) {
    for (const w of agronomyResult.warnings) {
      requiredActions.push(w.message);
    }
  }

  const unifiedResult = {
    status: agronomyResult.status,
    actionable: agronomyResult.actionable,
    farmSummary: {
      crop: farmingContext?.crop?.type ?? null,
      cropStage: farmingContext?.crop?.stage ?? null,
      area: agronomyResult.farmArea,
      location: farmingContext?.farm?.location ?? null,
      season: farmingContext?.farm?.season ?? null,
      irrigationMethod: farmingContext?.irrigation?.method ?? null,
      selectedSampleIndex: farmingContext?.soil?.selectedSampleIndex ?? 1,
    },
    soilAnalysis: {
      measurements: farmingContext?.soil?.verifiedParameters || [],
      classifications: agronomyResult.soilInterpretation,
      warnings: agronomyResult.warnings.filter((w) => w.code === 'UNKNOWN_NUTRIENT_BASIS'),
    },
    machineLearning: {
      status: mlResult.predictionStatus,
      modelVersion: mlResult.modelVersion,
      predictedCategory: mlResult.predictedCategory,
      usedForSelection: conflictResolution.selectionSource === 'agronomy_with_validated_ml_ranking',
      acceptedCandidates: conflictResolution.acceptedCandidates,
      rejectedCandidates: conflictResolution.rejectedCandidates,
      warnings: mlResult.warnings || [],
    },
    agronomy: {
      guideline: agronomyResult.guideline,
      nutrientRequirements: agronomyResult.nutrientRequirements,
      nutrientCredits: agronomyResult.previousNutrientCredits,
      organicCredits: agronomyResult.organicNutrientCredits,
      remainingNutrients: agronomyResult.remainingNutrients,
      fertilizers: agronomyResult.fertilizerProducts,
      applicationSchedule: agronomyResult.applicationSchedule,
    },
    explanation,
    quality: {
      soilVerified: (farmingContext?.soil?.verifiedParameters || []).length > 0,
      questionnaireComplete: Boolean(farmingContext?.dataQuality?.questionnaireComplete ?? true),
      guidelineApproved: agronomyResult.guideline?.reviewStatus === 'approved',
      nutrientBalanceValidated: agronomyResult.actionable,
      mlAssistanceAvailable: mlResult.predictionStatus === 'eligible',
      aiExplanationAvailable: explanation.source === 'gemini',
    },
    provenance: {
      engineVersion: AGRONOMY_ENGINE_VERSION,
      guidelineId: agronomyResult.guideline?.id ?? null,
      guidelineVersion: agronomyResult.guideline?.version ?? null,
      selectionSource: conflictResolution.selectionSource,
      mlModelVersion: mlResult.modelVersion,
      explanationSource: explanation.source,
      explanationPromptVersion: explanation.promptVersion,
      geminiModel: explanation.source === 'gemini' ? envConfig.geminiModel : null,
      calculatedAt: new Date().toISOString(),
    },
    warnings: agronomyResult.warnings,
    requiredActions,
    references: agronomyResult.guideline?.sourceReferences || [],
    calculationTrace: agronomyResult.calculationTrace,
  };

  logger.info('Recommendation orchestration completed', {
    requestId,
    status: unifiedResult.status,
    actionable: unifiedResult.actionable,
    mlStatus: unifiedResult.machineLearning.status,
    explanationSource: unifiedResult.explanation.source,
    durationMs: Date.now() - startedAt,
  });

  return unifiedResult;
}
