import { getFertilizerByIdOrKey } from '../fertilizers/fertilizer-catalog.js';
import {
  ACRE_TO_HECTARE,
  QUINTAL_TO_KG,
  TONNE_TO_KG,
  convertArea,
  roundTo,
} from '../../../shared/units/unit-converter.js';

export function calculatePreviousApplicationCredits({
  fertilizerApplications = [],
  fieldAreaHectares,
}) {
  const warnings = [];
  const unresolvedApplications = [];
  const declaredNutrientsKgHa = { N: 0, P2O5: 0, K2O: 0 };
  const eligibleCreditsKgHa = { N: 0, P2O5: 0, K2O: 0 };
  const entries = [];

  for (const app of fertilizerApplications) {
    const product = getFertilizerByIdOrKey(app.product);
    if (!product) {
      unresolvedApplications.push(`Unknown fertilizer grade for "${app.product}".`);
      continue;
    }

    const qty = app.quantity !== null && app.quantity !== undefined ? Number(app.quantity) : null;
    if (qty === null || Number.isNaN(qty) || qty < 0) {
      unresolvedApplications.push(`Missing or invalid quantity for ${product.shortName}.`);
      continue;
    }

    const unit = (app.unit || '').toLowerCase();
    let totalProductKg = null;
    let rateKgHa = null;

    const coveredArea = app.areaCovered?.value
      ? convertArea(app.areaCovered.value, app.areaCovered.unit).areaHectares
      : fieldAreaHectares;

    if (unit === 'kg') {
      totalProductKg = qty;
    } else if (unit === 'tonnes' || unit === 'tonne') {
      totalProductKg = qty * TONNE_TO_KG;
    } else if (unit === 'quintal' || unit === 'quintals') {
      totalProductKg = qty * QUINTAL_TO_KG;
    } else if (unit === 'bags') {
      const bagWeight = Number(app.bagWeightKg);
      if (Number.isNaN(bagWeight) || bagWeight <= 0) {
        unresolvedApplications.push(
          `Bag weight is unknown for ${qty} bags of ${product.shortName}; cannot compute nutrient credit.`
        );
        continue;
      }
      totalProductKg = qty * bagWeight;
    } else if (unit === 'kg/hectare' || unit === 'kg/ha') {
      rateKgHa = qty;
    } else if (unit === 'kg/acre') {
      rateKgHa = qty / ACRE_TO_HECTARE;
    } else {
      unresolvedApplications.push(`Unsupported unit "${app.unit}" for ${product.shortName}.`);
      continue;
    }

    if (rateKgHa === null && totalProductKg !== null) {
      if (!coveredArea || coveredArea <= 0) {
        unresolvedApplications.push(`Covered area is required to convert ${totalProductKg} kg of ${product.shortName} to kg/ha.`);
        continue;
      }
      rateKgHa = totalProductKg / coveredArea;
    }

    const contribN = rateKgHa * (product.compositionPercent.N / 100);
    const contribP = rateKgHa * (product.compositionPercent.P2O5 / 100);
    const contribK = rateKgHa * (product.compositionPercent.K2O / 100);

    declaredNutrientsKgHa.N += contribN;
    declaredNutrientsKgHa.P2O5 += contribP;
    declaredNutrientsKgHa.K2O += contribK;

    // Only credit applications made AFTER soil sampling (before sampling is already reflected in soil test)
    const isAfterSampling = app.samplingRelation !== 'before_sampling';
    if (isAfterSampling) {
      eligibleCreditsKgHa.N += contribN;
      eligibleCreditsKgHa.P2O5 += contribP;
      eligibleCreditsKgHa.K2O += contribK;
    } else {
      warnings.push(
        `${product.shortName} was applied before soil sampling and is not double-counted as an additional credit.`
      );
    }

    entries.push({
      productId: product.id,
      productName: product.shortName,
      rateKgHa: roundTo(rateKgHa, 2),
      samplingRelation: app.samplingRelation ?? 'unknown',
      credited: isAfterSampling,
      declaredNutrientsKgHa: {
        N: roundTo(contribN, 2),
        P2O5: roundTo(contribP, 2),
        K2O: roundTo(contribK, 2),
      },
    });
  }

  return {
    entries,
    declaredNutrientsKgHa,
    eligibleCreditsKgHa,
    unresolvedApplications,
    warnings,
  };
}

export function calculateNutrientBalance({
  requiredKgHa,
  previousCreditsKgHa = { N: 0, P2O5: 0, K2O: 0 },
  organicCreditsKgHa = { N: 0, P2O5: 0, K2O: 0 },
}) {
  const remaining = {};
  const excess = {};
  const warnings = [];

  for (const key of ['N', 'P2O5', 'K2O']) {
    const req = requiredKgHa?.[key];
    if (req === null || req === undefined) {
      remaining[key] = null;
      excess[key] = 0;
      continue;
    }

    const totalCredit = (previousCreditsKgHa[key] || 0) + (organicCreditsKgHa[key] || 0);
    const signedBalance = req - totalCredit;

    if (signedBalance < 0) {
      remaining[key] = 0;
      excess[key] = Math.abs(signedBalance);
      warnings.push(
        `Eligible ${key} credits (${roundTo(totalCredit, 2)} kg/ha) exceed requirement (${roundTo(req, 2)} kg/ha) by ${roundTo(excess[key], 2)} kg/ha. Additional ${key} set to 0.`
      );
    } else {
      remaining[key] = signedBalance;
      excess[key] = 0;
    }
  }

  return {
    remainingKgHa: remaining,
    excessKgHa: excess,
    warnings,
  };
}
