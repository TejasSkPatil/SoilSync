import { getFertilizerByIdOrKey } from '../fertilizers/fertilizer-catalog.js';
import { NUTRIENT_BALANCE_TOLERANCE_KG_HA } from '../agronomy.constants.js';
import { convertRatePerHaToPerAcre, roundTo } from '../../../shared/units/unit-converter.js';

export function calculateSingleProductMass(requiredNutrientMass, nutrientPercent) {
  if (
    requiredNutrientMass === null ||
    requiredNutrientMass === undefined ||
    !Number.isFinite(Number(requiredNutrientMass)) ||
    Number(requiredNutrientMass) < 0
  ) {
    throw new Error('Required nutrient mass must be a finite non-negative number.');
  }
  if (!Number.isFinite(Number(nutrientPercent)) || Number(nutrientPercent) <= 0) {
    throw new Error('Nutrient percentage must be greater than zero to avoid division by zero.');
  }

  const fraction = Number(nutrientPercent) / 100;
  return Number(requiredNutrientMass) / fraction;
}

export function calculateProductNutrientContribution(productMass, compositionPercent) {
  const mass = Number(productMass);
  return {
    N: mass * ((compositionPercent.N || 0) / 100),
    P2O5: mass * ((compositionPercent.P2O5 || 0) / 100),
    K2O: mass * ((compositionPercent.K2O || 0) / 100),
  };
}

export function calculateProcurementBags(requiredFieldKg, bagWeightKg) {
  if (!bagWeightKg || bagWeightKg <= 0 || requiredFieldKg <= 0) {
    return null;
  }
  const exactBags = requiredFieldKg / bagWeightKg;
  const wholeBags = Math.ceil(exactBags);
  const purchasedKg = wholeBags * bagWeightKg;
  const leftoverKg = purchasedKg - requiredFieldKg;

  return {
    bagWeightKg,
    exactBags: roundTo(exactBags, 2),
    wholeBagsToPurchase: wholeBags,
    purchasedKg: roundTo(purchasedKg, 2),
    applicationKg: roundTo(requiredFieldKg, 2),
    leftoverKg: roundTo(leftoverKg, 2),
  };
}

/**
 * Deterministic multi-nutrient balancer using DAP (18-46-0), MOP (0-0-60), and Urea (46-0-0).
 * Accounts for N supplied by DAP before calculating Urea so N is never double-counted.
 */
export function balanceFertilizerProducts({
  remainingNutrientsKgHa,
  fieldAreaHectares,
  bagWeightKg = null,
}) {
  const dap = getFertilizerByIdOrKey('dap-18-46-0');
  const mop = getFertilizerByIdOrKey('mop-0-0-60');
  const urea = getFertilizerByIdOrKey('urea-46-0-0');

  const reqN = remainingNutrientsKgHa.N ?? 0;
  const reqP = remainingNutrientsKgHa.P2O5 ?? 0;
  const reqK = remainingNutrientsKgHa.K2O ?? 0;

  const selected = [];
  const warnings = [];

  let nFromDap = 0;

  // 1. Supply P2O5 via DAP (18-46-0)
  if (reqP > 0 && dap) {
    const dapKgHa = calculateSingleProductMass(reqP, dap.compositionPercent.P2O5);
    const contrib = calculateProductNutrientContribution(dapKgHa, dap.compositionPercent);
    nFromDap = contrib.N;
    selected.push({ product: dap, kgPerHa: dapKgHa, contributionsKgHa: contrib });
  }

  // 2. Supply remaining N via Urea (46-0-0)
  const netN = reqN - nFromDap;
  if (netN > 0 && urea) {
    const ureaKgHa = calculateSingleProductMass(netN, urea.compositionPercent.N);
    const contrib = calculateProductNutrientContribution(ureaKgHa, urea.compositionPercent);
    selected.push({ product: urea, kgPerHa: ureaKgHa, contributionsKgHa: contrib });
  } else if (netN < -NUTRIENT_BALANCE_TOLERANCE_KG_HA) {
    warnings.push(
      `DAP supplied ${roundTo(nFromDap, 2)} kg/ha N, which exceeds remaining N target (${roundTo(reqN, 2)} kg/ha).`
    );
  }

  // 3. Supply K2O via MOP (0-0-60)
  if (reqK > 0 && mop) {
    const mopKgHa = calculateSingleProductMass(reqK, mop.compositionPercent.K2O);
    const contrib = calculateProductNutrientContribution(mopKgHa, mop.compositionPercent);
    selected.push({ product: mop, kgPerHa: mopKgHa, contributionsKgHa: contrib });
  }

  // Independent nutrient balance reconstruction
  const totalSupplied = { N: 0, P2O5: 0, K2O: 0 };
  const fertilizerProducts = selected.map(({ product, kgPerHa, contributionsKgHa }) => {
    totalSupplied.N += contributionsKgHa.N;
    totalSupplied.P2O5 += contributionsKgHa.P2O5;
    totalSupplied.K2O += contributionsKgHa.K2O;

    const kgPerAcre = convertRatePerHaToPerAcre(kgPerHa);
    const totalFieldKg = fieldAreaHectares ? kgPerHa * fieldAreaHectares : null;

    return {
      productId: product.id,
      fertilizerName: product.name,
      shortName: product.shortName,
      grade: product.grade,
      compositionPercent: product.compositionPercent,
      kgPerHectare: roundTo(kgPerHa, 2),
      kgPerAcre: roundTo(kgPerAcre, 2),
      totalFieldKg: roundTo(totalFieldKg, 2),
      procurementBags:
        totalFieldKg !== null && bagWeightKg
          ? calculateProcurementBags(totalFieldKg, bagWeightKg)
          : null,
      nutrientContributionsKgHa: {
        N: roundTo(contributionsKgHa.N, 2),
        P2O5: roundTo(contributionsKgHa.P2O5, 2),
        K2O: roundTo(contributionsKgHa.K2O, 2),
      },
      restrictions: product.restrictions,
    };
  });

  const residualDiff = {
    N: roundTo(reqN - totalSupplied.N, 3),
    P2O5: roundTo(reqP - totalSupplied.P2O5, 3),
    K2O: roundTo(reqK - totalSupplied.K2O, 3),
  };

  return {
    fertilizerProducts,
    totalSuppliedKgHa: {
      N: roundTo(totalSupplied.N, 2),
      P2O5: roundTo(totalSupplied.P2O5, 2),
      K2O: roundTo(totalSupplied.K2O, 2),
    },
    residualDiffKgHa: residualDiff,
    warnings,
  };
}
