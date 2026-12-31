import { roundTo } from '../../src/shared/units/unit-converter.js';

const POST_SOWING_STAGES = new Set([
  'recently_sown',
  'early_growth',
  'vegetative',
  'flowering',
  'grain_fruit_dev',
  'near_harvest',
]);

export function buildApplicationSchedule({
  guideline,
  fertilizerProducts,
  cropStage,
  fieldAreaHectares,
}) {
  const warnings = [];
  const splits = guideline?.stageSplit || [];

  if (splits.length === 0 || fertilizerProducts.length === 0) {
    return { applicationSchedule: [], warnings };
  }

  // Verify stage fractions sum to 1.0 for each nutrient
  for (const nutrient of ['N', 'P2O5', 'K2O']) {
    const sum = splits.reduce((acc, s) => acc + (s.fractions?.[nutrient] || 0), 0);
    if (sum > 0 && Math.abs(sum - 1.0) > 0.02) {
      warnings.push(`Stage split fractions for ${nutrient} sum to ${sum.toFixed(2)} instead of 1.00.`);
    }
  }

  const isAlreadySown = POST_SOWING_STAGES.has(cropStage);
  if (isAlreadySown) {
    warnings.push(
      'Crop is already sown; basal sowing dose is marked as already occurred/skipped and should not be blindly shifted without agronomist review.'
    );
  }

  const applicationSchedule = splits.map((stage) => {
    const isBasal = stage.stageId === 'basal';
    const stageSkipped = isAlreadySown && isBasal;

    const stageProducts = [];
    if (!stageSkipped) {
      for (const prod of fertilizerProducts) {
        // Assign P2O5/K2O sources to stages with P2O5/K2O fraction, and Urea to N fraction
        let fraction = 0;
        if (prod.compositionPercent.P2O5 > 0) {
          fraction = stage.fractions?.P2O5 || 0;
        } else if (prod.compositionPercent.K2O > 0) {
          fraction = stage.fractions?.K2O || 0;
        } else if (prod.compositionPercent.N > 0) {
          fraction = stage.fractions?.N || 0;
        }

        if (fraction > 0) {
          const stageKgHa = prod.kgPerHectare * fraction;
          const stageTotalKg = fieldAreaHectares ? stageKgHa * fieldAreaHectares : null;
          stageProducts.push({
            productId: prod.productId,
            productName: prod.shortName,
            grade: prod.grade,
            kgPerHectare: roundTo(stageKgHa, 2),
            totalFieldKg: roundTo(stageTotalKg, 2),
          });
        }
      }
    }

    return {
      stageId: stage.stageId,
      stageName: stage.stageName,
      timingDescription: stage.timingDescription,
      skipped: stageSkipped,
      products: stageProducts,
      precautions: stageSkipped
        ? ['Basal stage omitted because crop is already past sowing.']
        : ['Apply in moist soil or before light irrigation.'],
      status: guideline.reviewStatus,
    };
  });

  return { applicationSchedule, warnings };
}
