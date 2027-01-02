import { convertArea, convertRatePerHaToPerAcre, roundTo } from '../../../shared/units/unit-converter.js';
import { balanceFertilizerProducts } from '../engine/fertilizer-balancer.js';
import { calculatePreviousApplicationCredits } from '../engine/nutrient-credit.js';
import { evaluateProductEligibility } from './eligibility.service.js';

export function calculateDeterministicAgronomyPlan({
  farmingContext,
  approvedGuidelines = [],
  fertilizerCatalog,
}) {
  const cropType = farmingContext?.crop?.type?.trim()?.toLowerCase() || null;
  const state = farmingContext?.farm?.location?.state?.trim()?.toLowerCase() || null;
  const season = farmingContext?.farm?.season?.trim()?.toLowerCase() || null;
  const area = farmingContext?.farm?.area;

  const warnings = [];
  const missingInformation = [];

  if (!area || !area.value || Number(area.value) <= 0 || !area.unit) {
    missingInformation.push('farm_area');
    return {
      status: 'insufficient_data',
      actionable: false,
      nutrientRequirements: null,
      fertilizers: [],
      applicationSchedule: [],
      eligibility: { eligibleProducts: [], excludedProducts: [] },
      warnings: ['Positive field area and unit are required for fertilizer calculations.'],
      missingInformation,
      references: [],
    };
  }

  const { areaHectares } = convertArea(area.value, area.unit);

  const matchingRule = (approvedGuidelines || []).find(
    (g) =>
      (g.status === 'approved' || g.reviewStatus === 'approved') &&
      (!g.crop || g.crop.toLowerCase() === cropType) &&
      (!g.state || !state || g.state.toLowerCase() === state) &&
      (!g.season || !season || g.season.toLowerCase() === season),
  );

  if (!matchingRule) {
    return {
      status: cropType ? 'unsupported_crop' : 'insufficient_data',
      actionable: false,
      nutrientRequirements: null,
      fertilizers: [],
      applicationSchedule: [],
      eligibility: { eligibleProducts: [], excludedProducts: [] },
      warnings: [
        cropType
          ? `No approved agronomic calculation rule is available for ${cropType} in this context.`
          : 'Crop information is required to resolve agronomic rules.',
      ],
      missingInformation: cropType ? [] : ['crop_type'],
      references: [],
    };
  }

  const soilParams = new Map(
    (farmingContext?.soil?.verifiedParameters || []).map((p) => [p.key, p]),
  );

  const missingNutrients = [];
  const incompatibleBases = [];

  for (const key of ['nitrogen', 'phosphorus', 'potassium']) {
    const param = soilParams.get(key);
    if (!param || param.value === null || param.value === undefined) {
      missingNutrients.push(key);
      missingInformation.push(key);
    }
  }

  const pRow = soilParams.get('phosphorus');
  if (
    pRow &&
    matchingRule.requiredPhosphorusBasis &&
    pRow.basis &&
    pRow.basis.toUpperCase() !== matchingRule.requiredPhosphorusBasis.toUpperCase()
  ) {
    incompatibleBases.push('phosphorus');
    warnings.push(
      `Phosphorus measurement basis (${pRow.basis}) does not match rule requirement (${matchingRule.requiredPhosphorusBasis}); phosphorus dose withheld.`,
    );
  }

  const baselineReq = matchingRule.nutrientRequirementsKgHa || { N: 0, P2O5: 0, K2O: 0 };
  const credits = calculatePreviousApplicationCredits({
    fertilizerApplications: farmingContext?.history?.fertilizerApplications || [],
    fieldAreaHectares: areaHectares,
  });
  warnings.push(...credits.warnings, ...credits.unresolvedApplications);

  const remaining = {
    N: missingNutrients.includes('nitrogen')
      ? 0
      : Math.max(0, (baselineReq.N || 0) - (credits.eligibleCreditsKgHa?.N || 0)),
    P2O5:
      missingNutrients.includes('phosphorus') || incompatibleBases.includes('phosphorus')
        ? 0
        : Math.max(0, (baselineReq.P2O5 || 0) - (credits.eligibleCreditsKgHa?.P2O5 || 0)),
    K2O: missingNutrients.includes('potassium')
      ? 0
      : Math.max(0, (baselineReq.K2O || 0) - (credits.eligibleCreditsKgHa?.K2O || 0)),
  };

  const eligibility = evaluateProductEligibility({
    cropType,
    remainingNutrientsKgHa: remaining,
    irrigationMethod: farmingContext?.irrigation?.method,
    missingNutrients,
    incompatibleBases,
    fertilizerCatalog,
  });

  const balanced = balanceFertilizerProducts({
    remainingNutrientsKgHa: remaining,
    fieldAreaHectares: areaHectares,
  });

  const fertilizers = (balanced.fertilizerProducts || []).map((item) => ({
    productId: item.productId,
    fertilizerName: item.fertilizerName,
    shortName: item.shortName,
    grade: item.grade,
    compositionPercent: item.compositionPercent,
    kgPerHectare: item.kgPerHectare,
    kgPerAcre: item.kgPerAcre,
    totalFieldKg: item.totalFieldKg,
    nutrientContributionsKgHa: item.nutrientContributionsKgHa,
    restrictions: item.restrictions || [],
    referenceId: matchingRule.id,
  }));

  const hasPartialMissing = missingNutrients.length > 0 || incompatibleBases.length > 0;
  const status = fertilizers.length === 0 && hasPartialMissing ? 'partial' : hasPartialMissing ? 'partial' : 'complete';

  return {
    status,
    actionable: fertilizers.length > 0,
    areaHectares: roundTo(areaHectares, 6),
    nutrientRequirements: {
      baselineKgHa: baselineReq,
      previousCreditsKgHa: credits.eligibleCreditsKgHa,
      remainingKgHa: remaining,
    },
    fertilizers,
    applicationSchedule: [],
    eligibility: {
      eligibleProducts: eligibility.eligibleProducts.map((p) => p.id),
      excludedProducts: eligibility.excludedProducts,
    },
    warnings: [...warnings, ...(balanced.warnings || [])],
    missingInformation,
    references: [
      {
        id: matchingRule.id,
        title: matchingRule.referenceTitle || matchingRule.id,
        organization: matchingRule.organization || 'Agronomic Registry',
      },
    ],
  };
}
