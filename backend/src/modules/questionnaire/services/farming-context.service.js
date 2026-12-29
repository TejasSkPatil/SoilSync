import { CORE_SOIL_PARAMETER_KEYS } from '../../soil-report/soil-report.constants.js';
import { QUESTION_BANK_MAP } from '../question-bank/index.js';
import { QUESTIONNAIRE_SCHEMA_VERSION } from '../questionnaire.constants.js';
import { isQuestionEligible, pruneObsoleteAnswers, toAnswerMap } from '../rules/dependency-rules.js';
import { convertArea, normalizeFertilizerQuantity } from './answer-normalizer.service.js';

export function buildNormalizedFarmingContext({ soilReport = null, answers = [] }) {
  const { activeAnswers, removedQuestionIds } = pruneObsoleteAnswers(
    answers,
    QUESTION_BANK_MAP,
    soilReport
  );
  const map = toAnswerMap(activeAnswers);

  const areaAnswer = map.get('farm_area');
  const normalizedArea = convertArea(areaAnswer?.value, areaAnswer?.unit);
  const locationVal = map.get('farm_location')?.value || {};

  const fertilizerAppliedVal = map.get('fertilizer_applied')?.value;
  const rawFertilizerEntries = Array.isArray(map.get('fertilizer_applications')?.value)
    ? map.get('fertilizer_applications').value
    : [];

  const fertilizerApplications =
    fertilizerAppliedVal === 'yes'
      ? rawFertilizerEntries.map((entry) => ({
          ...entry,
          normalization: normalizeFertilizerQuantity(entry),
        }))
      : [];

  const manureAppliedVal = map.get('organic_manure_applied')?.value;
  const rawManureEntries = Array.isArray(map.get('organic_applications')?.value)
    ? map.get('organic_applications').value
    : [];

  const organicApplications =
    manureAppliedVal === 'yes'
      ? rawManureEntries.map((entry) => ({
          ...entry,
          normalization: normalizeFertilizerQuantity(entry),
        }))
      : [];

  const verifiedSoilParams = (soilReport?.parameters || []).filter(
    (p) => p.value !== null && p.value !== undefined && p.value !== ''
  );
  const verifiedSoilKeys = new Set(verifiedSoilParams.map((p) => p.key));
  const missingSoilKeys = CORE_SOIL_PARAMETER_KEYS.filter((k) => !verifiedSoilKeys.has(k));

  const missingFarmingFields = [];
  for (const q of QUESTION_BANK_MAP.values()) {
    if (q.required && isQuestionEligible(q, map, soilReport) && !map.has(q.id)) {
      missingFarmingFields.push(q.id);
    }
  }

  const warnings = [];
  if (map.get('crop_type')?.value === 'other') {
    warnings.push('Selected crop is marked as "Other"; verified crop-specific recommendation support may be limited.');
  }
  if (missingSoilKeys.length > 0) {
    warnings.push(`Missing core soil parameters: ${missingSoilKeys.join(', ')}.`);
  }

  const questionnaireComplete = missingFarmingFields.length === 0;
  let recommendationReadiness = 'ready';
  if (!questionnaireComplete) {
    recommendationReadiness = 'incomplete';
  } else if (missingSoilKeys.length > 0 || warnings.length > 0) {
    recommendationReadiness = 'needs_review';
  }

  return {
    schemaVersion: QUESTIONNAIRE_SCHEMA_VERSION,
    crop: {
      type: map.get('crop_type')?.value ?? null,
      variety: map.get('crop_variety')?.value ?? null,
      stage: map.get('crop_stage')?.value ?? null,
      sowingDate: map.get('sowing_date')?.value ?? null,
      targetYield: map.get('expected_yield')?.value
        ? {
            value: map.get('expected_yield').value,
            unit: map.get('expected_yield').unit ?? null,
          }
        : null,
    },
    farm: {
      area: {
        value: normalizedArea.originalValue,
        unit: normalizedArea.originalUnit,
        areaHectares: normalizedArea.areaHectares,
        conversionStatus: normalizedArea.conversionStatus,
      },
      location: {
        state: locationVal.state ?? null,
        district: locationVal.district ?? null,
        village: locationVal.village ?? null,
      },
      season: map.get('farming_season')?.value ?? null,
      rainfallConditions: map.get('rainfall_conditions')?.value ?? null,
    },
    irrigation: {
      method: map.get('irrigation_method')?.value ?? null,
      frequency: map.get('irrigation_frequency')?.value ?? null,
      waterAvailability: map.get('water_availability')?.value ?? null,
      drainage: map.get('waterlogging_drainage')?.value ?? null,
      source: map.get('irrigation_source')?.value ?? null,
    },
    soil: {
      selectedSampleIndex: soilReport?.sampleIndex ?? 1,
      texture: map.get('soil_texture')?.value ?? null,
      soilType: map.get('soil_type')?.value ?? null,
      verifiedParameters: verifiedSoilParams,
    },
    history: {
      previousCrop: map.get('previous_crop')?.value ?? null,
      residueHandling: map.get('crop_residue_handling')?.value ?? null,
      fallowDuration: map.get('fallow_duration')?.value ?? null,
      fertilizerApplied:
        fertilizerAppliedVal === 'yes' ? true : fertilizerAppliedVal === 'no' ? false : 'unknown',
      fertilizerApplications,
      organicManureApplied:
        manureAppliedVal === 'yes' ? true : manureAppliedVal === 'no' ? false : 'unknown',
      organicApplications,
    },
    farmingProblems: Array.isArray(map.get('farming_problems')?.value)
      ? map.get('farming_problems').value
      : [],
    removedObsoleteAnswers: removedQuestionIds,
    dataQuality: {
      missingFields: [...missingSoilKeys, ...missingFarmingFields],
      warnings,
      questionnaireComplete,
      recommendationReadiness,
    },
  };
}
