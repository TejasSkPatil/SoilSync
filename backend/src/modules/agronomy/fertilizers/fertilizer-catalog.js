import { FERTILIZER_CATALOG_VERSION } from '../agronomy.constants.js';

export const FERTILIZER_PRODUCTS = [
  {
    id: 'urea-46-0-0',
    name: 'Urea',
    shortName: 'Urea',
    grade: '46-0-0',
    compositionPercent: { N: 46, P2O5: 0, K2O: 0, S: 0 },
    formulation: 'prilled_granular',
    supportedMethods: ['broadcast', 'top_dressing', 'fertigation', 'band_placement'],
    restrictions: ['Avoid direct seed contact; apply before light irrigation.'],
    version: FERTILIZER_CATALOG_VERSION,
    reviewStatus: 'approved',
  },
  {
    id: 'dap-18-46-0',
    name: 'Di-Ammonium Phosphate',
    shortName: 'DAP',
    grade: '18-46-0',
    compositionPercent: { N: 18, P2O5: 46, K2O: 0, S: 0 },
    formulation: 'granular',
    supportedMethods: ['basal_placement', 'band_placement'],
    restrictions: ['Primary basal phosphorus source; avoid mixing with alkaline lime.'],
    version: FERTILIZER_CATALOG_VERSION,
    reviewStatus: 'approved',
  },
  {
    id: 'mop-0-0-60',
    name: 'Muriate of Potash',
    shortName: 'MOP',
    grade: '0-0-60',
    compositionPercent: { N: 0, P2O5: 0, K2O: 60, S: 0 },
    formulation: 'crystalline_granular',
    supportedMethods: ['basal_incorporation', 'band_placement'],
    restrictions: ['Incorporate into topsoil at sowing; avoid chloride-sensitive crops if restricted.'],
    version: FERTILIZER_CATALOG_VERSION,
    reviewStatus: 'approved',
  },
  {
    id: 'ssp-0-16-0',
    name: 'Single Super Phosphate',
    shortName: 'SSP',
    grade: '0-16-0',
    compositionPercent: { N: 0, P2O5: 16, K2O: 0, S: 11 },
    formulation: 'powder_granular',
    supportedMethods: ['basal_incorporation', 'band_placement'],
    restrictions: ['Contains sulphur (~11% S nominal); verify label composition.'],
    version: FERTILIZER_CATALOG_VERSION,
    reviewStatus: 'pending_review',
  },
  {
    id: 'ammonium-sulphate-20.6-0-0',
    name: 'Ammonium Sulphate',
    shortName: 'AS',
    grade: '20.6-0-0-24S',
    compositionPercent: { N: 20.6, P2O5: 0, K2O: 0, S: 24 },
    formulation: 'crystalline',
    supportedMethods: ['basal_incorporation', 'top_dressing'],
    restrictions: ['Acid-forming nitrogen source; suitable for alkaline soils.'],
    version: FERTILIZER_CATALOG_VERSION,
    reviewStatus: 'pending_review',
  },
  {
    id: 'npk-10-26-26',
    name: 'NPK 10:26:26',
    shortName: 'NPK 10:26:26',
    grade: '10-26-26',
    compositionPercent: { N: 10, P2O5: 26, K2O: 26, S: 0 },
    formulation: 'complex_granular',
    supportedMethods: ['basal_placement'],
    restrictions: [],
    version: FERTILIZER_CATALOG_VERSION,
    reviewStatus: 'approved',
  },
  {
    id: 'npk-12-32-16',
    name: 'NPK 12:32:16',
    shortName: 'NPK 12:32:16',
    grade: '12-32-16',
    compositionPercent: { N: 12, P2O5: 32, K2O: 16, S: 0 },
    formulation: 'complex_granular',
    supportedMethods: ['basal_placement'],
    restrictions: [],
    version: FERTILIZER_CATALOG_VERSION,
    reviewStatus: 'approved',
  },
  {
    id: 'npk-19-19-19',
    name: 'NPK 19:19:19 (Water Soluble)',
    shortName: 'NPK 19:19:19',
    grade: '19-19-19',
    compositionPercent: { N: 19, P2O5: 19, K2O: 19, S: 0 },
    formulation: 'water_soluble',
    supportedMethods: ['fertigation', 'foliar'],
    restrictions: [],
    version: FERTILIZER_CATALOG_VERSION,
    reviewStatus: 'approved',
  },
  {
    id: 'npk-20-20-0',
    name: 'NPK 20:20:0',
    shortName: 'NPK 20:20:0',
    grade: '20-20-0',
    compositionPercent: { N: 20, P2O5: 20, K2O: 0, S: 0 },
    formulation: 'complex_granular',
    supportedMethods: ['basal_placement'],
    restrictions: [],
    version: FERTILIZER_CATALOG_VERSION,
    reviewStatus: 'approved',
  },
];

export const FERTILIZER_CATALOG_MAP = new Map(
  FERTILIZER_PRODUCTS.map((p) => [p.id, p])
);

const SHORT_NAME_MAP = new Map([
  ['urea', 'urea-46-0-0'],
  ['dap', 'dap-18-46-0'],
  ['mop', 'mop-0-0-60'],
  ['ssp', 'ssp-0-16-0'],
  ['ammonium_sulphate', 'ammonium-sulphate-20.6-0-0'],
  ['npk_10_26_26', 'npk-10-26-26'],
  ['npk_12_32_16', 'npk-12-32-16'],
  ['npk_19_19_19', 'npk-19-19-19'],
  ['npk_20_20_0', 'npk-20-20-0'],
]);

export function getFertilizerByIdOrKey(idOrKey) {
  if (!idOrKey) return null;
  if (FERTILIZER_CATALOG_MAP.has(idOrKey)) {
    return FERTILIZER_CATALOG_MAP.get(idOrKey);
  }
  const mappedId = SHORT_NAME_MAP.get(String(idOrKey).toLowerCase());
  return mappedId ? FERTILIZER_CATALOG_MAP.get(mappedId) ?? null : null;
}

export function getPublicFertilizerCatalog() {
  return FERTILIZER_PRODUCTS.map((p) => ({
    id: p.id,
    name: p.name,
    shortName: p.shortName,
    grade: p.grade,
    compositionPercent: p.compositionPercent,
    formulation: p.formulation,
    supportedMethods: p.supportedMethods,
    reviewStatus: p.reviewStatus,
    version: p.version,
  }));
}
