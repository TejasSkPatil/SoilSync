import {
  AGRONOMY_ENGINE_VERSION,
  AGRONOMY_ERROR_CODES,
  AGRONOMY_SCHEMA_VERSION,
  READINESS_STATUS,
} from './legacy-constants.js';
import { convertArea, roundTo } from '../../src/shared/units/unit-converter.js';
import { selectApplicableGuideline } from './guideline-selector.js';
import { interpretSoilParameters } from './soil-interpreter.js';
import {
  calculateNutrientBalance,
  calculatePreviousApplicationCredits,
} from '../../src/modules/agronomy/engine/nutrient-credit.js';
import { balanceFertilizerProducts } from '../../src/modules/agronomy/engine/fertilizer-balancer.js';
import { buildApplicationSchedule } from './schedule-calculator.js';

export function runAgronomicCalculation(farmingContext, options = {}) {
  const { customRegistry, bagWeightKg = null } = options;
  const trace = [];
  const warnings = [];

  const crop = farmingContext?.crop?.type ?? null;
  const rawArea = farmingContext?.farm?.area?.value;
  const rawAreaUnit = farmingContext?.farm?.area?.unit;
  const areaInfo = convertArea(rawArea, rawAreaUnit);

  if (areaInfo.areaHectares === null || areaInfo.areaHectares <= 0) {
    return {
      status: READINESS_STATUS.INVALID,
      actionable: false,
      crop,
      farmArea: areaInfo,
      guideline: null,
      soilInterpretation: [],
      nutrientRequirements: null,
      previousNutrientCredits: null,
      organicNutrientCredits: null,
      remainingNutrients: null,
      fertilizerProducts: [],
      applicationSchedule: [],
      warnings: [
        {
          code: AGRONOMY_ERROR_CODES.INVALID_FARM_AREA,
          message: 'A valid positive farm area with unit (acre or hectare) is required.',
        },
      ],
      calculationTrace: trace,
      meta: {
        engineVersion: AGRONOMY_ENGINE_VERSION,
        schemaVersion: AGRONOMY_SCHEMA_VERSION,
      },
    };
  }

  trace.push({
    step: 'area_normalization',
    description: 'Normalize field area to hectares.',
    input: { value: areaInfo.originalValue, unit: areaInfo.originalUnit },
    output: { value: areaInfo.areaHectares, unit: 'ha' },
  });

  // 1. Soil interpretation
  const verifiedParams = farmingContext?.soil?.verifiedParameters || [];
  const soilResult = interpretSoilParameters(verifiedParams);
  for (const w of soilResult.warnings) {
    warnings.push({ code: AGRONOMY_ERROR_CODES.UNKNOWN_NUTRIENT_BASIS, message: w });
  }

  // 2. Guideline selection
  const selection = selectApplicableGuideline(farmingContext, customRegistry);
  if (!selection.guideline) {
    const code =
      selection.reason === 'GUIDELINE_CONFLICT'
        ? AGRONOMY_ERROR_CODES.GUIDELINE_CONFLICT
        : AGRONOMY_ERROR_CODES.GUIDELINE_NOT_FOUND;

    warnings.push({
      code,
      message: `No approved guideline found for ${crop || 'selected crop'} in ${farmingContext?.farm?.location?.state || 'selected region'}.`,
    });

    return {
      status: READINESS_STATUS.UNSUPPORTED,
      actionable: false,
      crop,
      farmArea: {
        value: areaInfo.originalValue,
        unit: areaInfo.originalUnit,
        hectares: roundTo(areaInfo.areaHectares, 6),
      },
      guideline: null,
      soilInterpretation: soilResult.interpretations,
      nutrientRequirements: null,
      previousNutrientCredits: null,
      organicNutrientCredits: null,
      remainingNutrients: null,
      fertilizerProducts: [],
      applicationSchedule: [],
      warnings,
      calculationTrace: trace,
      meta: {
        engineVersion: AGRONOMY_ENGINE_VERSION,
        schemaVersion: AGRONOMY_SCHEMA_VERSION,
      },
    };
  }

  const guideline = selection.guideline;
  trace.push({
    step: 'guideline_selection',
    description: 'Selected applicable agricultural guideline.',
    guidelineId: guideline.id,
    guidelineVersion: guideline.version,
    reviewStatus: guideline.reviewStatus,
    methodology: guideline.methodology,
  });

  // 3. Check required soil measurements
  const presentKeys = new Set(
    verifiedParams
      .filter((p) => p.value !== null && p.value !== undefined && p.value !== '')
      .map((p) => p.key)
  );
  const missingReq = (guideline.requiredMeasurements || []).filter((k) => !presentKeys.has(k));
  if (missingReq.length > 0) {
    warnings.push({
      code: AGRONOMY_ERROR_CODES.MISSING_REQUIRED_MEASUREMENT,
      message: `Missing required soil measurements: ${missingReq.join(', ')}.`,
    });
  }

  // 4. Previous fertilizer credits
  const prevApps = farmingContext?.history?.fertilizerApplications || [];
  const prevCreditResult = calculatePreviousApplicationCredits({
    fertilizerApplications: prevApps,
    fieldAreaHectares: areaInfo.areaHectares,
  });
  for (const msg of prevCreditResult.unresolvedApplications) {
    warnings.push({ code: AGRONOMY_ERROR_CODES.PREVIOUS_APPLICATION_UNRESOLVED, message: msg });
  }
  for (const msg of prevCreditResult.warnings) {
    warnings.push({ code: 'PREVIOUS_APPLICATION_INFO', message: msg });
  }

  // 5. Organic manure history (no invented nutrient credits)
  const organicApps = farmingContext?.history?.organicApplications || [];
  if (organicApps.length > 0) {
    warnings.push({
      code: 'ORGANIC_CREDIT_UNSPECIFIED',
      message:
        'Organic manure applications are recorded for context; nutrient credits are not invented without verified manure analysis.',
    });
  }

  // 6. Guideline approval gate (withhold actionable quantities if pending_review / draft)
  const isApprovedGuideline = guideline.reviewStatus === 'approved';
  if (!isApprovedGuideline) {
    warnings.push({
      code: AGRONOMY_ERROR_CODES.GUIDELINE_REVIEW_REQUIRED,
      message:
        'An approved agricultural guideline is required before releasing actionable production fertilizer quantities.',
    });
  }

  const hasBlockingIssues =
    !isApprovedGuideline ||
    missingReq.length > 0 ||
    prevCreditResult.unresolvedApplications.length > 0;

  if (hasBlockingIssues) {
    return {
      status: !isApprovedGuideline
        ? READINESS_STATUS.NEEDS_REVIEW
        : missingReq.length > 0
          ? READINESS_STATUS.INCOMPLETE
          : READINESS_STATUS.NEEDS_REVIEW,
      actionable: false,
      crop,
      farmArea: {
        value: areaInfo.originalValue,
        unit: areaInfo.originalUnit,
        hectares: roundTo(areaInfo.areaHectares, 6),
      },
      guideline: {
        id: guideline.id,
        version: guideline.version,
        reviewStatus: guideline.reviewStatus,
        methodology: guideline.methodology,
        sourceReferences: guideline.sourceReferences,
      },
      soilInterpretation: soilResult.interpretations,
      nutrientRequirements: null,
      previousNutrientCredits: prevCreditResult,
      organicNutrientCredits: { entries: organicApps, creditsKgHa: { N: 0, P2O5: 0, K2O: 0 } },
      remainingNutrients: null,
      fertilizerProducts: [],
      applicationSchedule: [],
      warnings,
      calculationTrace: trace,
      meta: {
        engineVersion: AGRONOMY_ENGINE_VERSION,
        schemaVersion: AGRONOMY_SCHEMA_VERSION,
      },
    };
  }

  // 7. Approved Calculation: Baseline -> Credits -> Balance -> Products -> Schedule
  const baseline = guideline.nutrientRequirementsKgHa;
  const balance = calculateNutrientBalance({
    requiredKgHa: baseline,
    previousCreditsKgHa: prevCreditResult.eligibleCreditsKgHa,
    organicCreditsKgHa: { N: 0, P2O5: 0, K2O: 0 },
  });
  for (const w of balance.warnings) {
    warnings.push({ code: 'NUTRIENT_CREDIT_EXCESS', message: w });
  }

  trace.push({
    step: 'nutrient_balance',
    description: 'Subtract eligible previous application credits from baseline requirement.',
    baselineKgHa: baseline,
    eligibleCreditsKgHa: prevCreditResult.eligibleCreditsKgHa,
    remainingKgHa: balance.remainingKgHa,
  });

  const balanced = balanceFertilizerProducts({
    remainingNutrientsKgHa: balance.remainingKgHa,
    fieldAreaHectares: areaInfo.areaHectares,
    bagWeightKg,
  });
  for (const w of balanced.warnings) {
    warnings.push({ code: 'NUTRIENT_BALANCE_WARNING', message: w });
  }

  trace.push({
    step: 'fertilizer_balancing',
    description: 'Select compatible products (DAP, Urea, MOP) without double-counting N from DAP.',
    suppliedKgHa: balanced.totalSuppliedKgHa,
    residualDiffKgHa: balanced.residualDiffKgHa,
  });

  const scheduleResult = buildApplicationSchedule({
    guideline,
    fertilizerProducts: balanced.fertilizerProducts,
    cropStage: farmingContext?.crop?.stage,
    fieldAreaHectares: areaInfo.areaHectares,
  });
  for (const w of scheduleResult.warnings) {
    warnings.push({ code: 'SCHEDULE_WARNING', message: w });
  }

  return {
    status: READINESS_STATUS.READY,
    actionable: true,
    crop,
    farmArea: {
      value: areaInfo.originalValue,
      unit: areaInfo.originalUnit,
      hectares: roundTo(areaInfo.areaHectares, 6),
    },
    guideline: {
      id: guideline.id,
      version: guideline.version,
      reviewStatus: guideline.reviewStatus,
      methodology: guideline.methodology,
      sourceReferences: guideline.sourceReferences,
    },
    soilInterpretation: soilResult.interpretations,
    nutrientRequirements: {
      basis: 'kg_per_hectare',
      baseline,
      previousCredits: prevCreditResult.eligibleCreditsKgHa,
      remaining: balance.remainingKgHa,
      excess: balance.excessKgHa,
    },
    previousNutrientCredits: prevCreditResult,
    organicNutrientCredits: { entries: organicApps, creditsKgHa: { N: 0, P2O5: 0, K2O: 0 } },
    remainingNutrients: balance.remainingKgHa,
    fertilizerProducts: balanced.fertilizerProducts,
    applicationSchedule: scheduleResult.applicationSchedule,
    warnings,
    calculationTrace: trace,
    meta: {
      engineVersion: AGRONOMY_ENGINE_VERSION,
      schemaVersion: AGRONOMY_SCHEMA_VERSION,
    },
  };
}
