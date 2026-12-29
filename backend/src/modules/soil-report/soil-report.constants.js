export const EXTRACTION_STATUS = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  EXTRACTED: 'extracted',
  PARTIAL: 'partial',
  NEEDS_REVIEW: 'needs_review',
  UNSUPPORTED: 'unsupported',
  FAILED: 'failed',
};

export const VERIFICATION_STATUS = {
  UNVERIFIED: 'unverified',
  MISSING: 'missing',
  UNREADABLE: 'unreadable',
  AMBIGUOUS: 'ambiguous',
  INVALID: 'invalid',
  CORRECTED: 'corrected',
  VERIFIED: 'verified',
};

export const ALLOWED_UPLOAD_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
export const MAX_IMAGE_WIDTH = 10000;
export const MAX_IMAGE_HEIGHT = 10000;

export const SUPPORTED_UNITS = [
  'kg/ha',
  'kg/acre',
  'ppm',
  'mg/kg',
  '%',
  'dS/m',
  'mS/cm',
  'µS/cm',
  'cmol(+)/kg',
  'pH',
];

export const UNIT_ALIASES = {
  'kg/ha': 'kg/ha',
  'kg per ha': 'kg/ha',
  'kg per hectare': 'kg/ha',
  'kg/hectare': 'kg/ha',
  'kg/acre': 'kg/acre',
  'kg per acre': 'kg/acre',
  ppm: 'ppm',
  'mg/kg': 'mg/kg',
  'mg per kg': 'mg/kg',
  '%': '%',
  percent: '%',
  percentage: '%',
  'ds/m': 'dS/m',
  'ms/cm': 'mS/cm',
  'us/cm': 'µS/cm',
  'µs/cm': 'µS/cm',
  'cmol(+)/kg': 'cmol(+)/kg',
  'meq/100g': 'cmol(+)/kg',
  ph: 'pH',
  unitless: 'pH',
};

export const SOIL_PARAMETER_DICTIONARY = [
  {
    key: 'nitrogen',
    displayName: 'Nitrogen (Available N)',
    category: 'primary',
    isNumeric: true,
    min: 0,
    aliases: ['n', 'nitrogen', 'available nitrogen', 'available n', 'av. n', 'av n', 'नत्र', 'नाइट्रोजन'],
  },
  {
    key: 'phosphorus',
    displayName: 'Phosphorus (Available P)',
    category: 'primary',
    isNumeric: true,
    min: 0,
    aliases: ['p', 'phosphorus', 'available phosphorus', 'available p', 'av. p', 'p2o5', 'स्फुरद', 'फॉस्फोरस'],
  },
  {
    key: 'potassium',
    displayName: 'Potassium (Available K)',
    category: 'primary',
    isNumeric: true,
    min: 0,
    aliases: ['k', 'potassium', 'available potassium', 'available k', 'av. k', 'k2o', 'पालाश', 'पोटाश'],
  },
  {
    key: 'ph',
    displayName: 'Soil pH',
    category: 'property',
    isNumeric: true,
    min: 0,
    max: 14,
    aliases: ['ph', 'soil ph', 'ph value', 'reaction (ph)', 'सामू'],
  },
  {
    key: 'electrical_conductivity',
    displayName: 'Electrical Conductivity (EC)',
    category: 'property',
    isNumeric: true,
    min: 0,
    aliases: ['ec', 'e.c.', 'e.c', 'electrical conductivity', 'conductivity', 'विद्युत वाहकता'],
  },
  {
    key: 'organic_carbon',
    displayName: 'Organic Carbon (OC)',
    category: 'property',
    isNumeric: true,
    min: 0,
    max: 100,
    aliases: ['oc', 'o.c.', 'o.c', 'organic carbon', 'सेंद्रिय कर्ब', 'जैविक कार्बन'],
  },
  {
    key: 'organic_matter',
    displayName: 'Organic Matter (OM)',
    category: 'property',
    isNumeric: true,
    min: 0,
    max: 100,
    aliases: ['om', 'organic matter'],
  },
  {
    key: 'soil_texture',
    displayName: 'Soil Texture',
    category: 'property',
    isNumeric: false,
    aliases: ['soil texture', 'texture'],
  },
  {
    key: 'soil_type',
    displayName: 'Soil Type',
    category: 'property',
    isNumeric: false,
    aliases: ['soil type', 'soil class', 'soil classification'],
  },
  {
    key: 'soil_moisture',
    displayName: 'Soil Moisture',
    category: 'property',
    isNumeric: true,
    min: 0,
    max: 100,
    aliases: ['soil moisture', 'moisture'],
  },
  {
    key: 'sulphur',
    displayName: 'Sulphur (S)',
    category: 'secondary',
    isNumeric: true,
    min: 0,
    aliases: ['s', 'sulphur', 'sulfur', 'available sulphur', 'available sulfur'],
  },
  {
    key: 'calcium',
    displayName: 'Calcium (Ca)',
    category: 'secondary',
    isNumeric: true,
    min: 0,
    aliases: ['ca', 'calcium', 'exchangeable calcium'],
  },
  {
    key: 'magnesium',
    displayName: 'Magnesium (Mg)',
    category: 'secondary',
    isNumeric: true,
    min: 0,
    aliases: ['mg', 'magnesium', 'exchangeable magnesium'],
  },
  {
    key: 'zinc',
    displayName: 'Zinc (Zn)',
    category: 'micronutrient',
    isNumeric: true,
    min: 0,
    aliases: ['zn', 'zinc', 'available zinc'],
  },
  {
    key: 'iron',
    displayName: 'Iron (Fe)',
    category: 'micronutrient',
    isNumeric: true,
    min: 0,
    aliases: ['fe', 'iron', 'available iron'],
  },
  {
    key: 'manganese',
    displayName: 'Manganese (Mn)',
    category: 'micronutrient',
    isNumeric: true,
    min: 0,
    aliases: ['mn', 'manganese', 'available manganese'],
  },
  {
    key: 'copper',
    displayName: 'Copper (Cu)',
    category: 'micronutrient',
    isNumeric: true,
    min: 0,
    aliases: ['cu', 'copper', 'available copper'],
  },
  {
    key: 'boron',
    displayName: 'Boron (B)',
    category: 'micronutrient',
    isNumeric: true,
    min: 0,
    aliases: ['b', 'boron', 'available boron'],
  },
  {
    key: 'molybdenum',
    displayName: 'Molybdenum (Mo)',
    category: 'micronutrient',
    isNumeric: true,
    min: 0,
    aliases: ['mo', 'molybdenum'],
  },
];

export const CORE_SOIL_PARAMETER_KEYS = ['ph', 'nitrogen', 'phosphorus', 'potassium', 'organic_carbon'];

export function resolveSoilParameterDefinition(rawKey, originalLabel) {
  const candidates = [rawKey, originalLabel]
    .filter((v) => typeof v === 'string' && v.trim().length > 0)
    .map((v) => v.trim().toLowerCase());

  for (const candidate of candidates) {
    const exactKeyMatch = SOIL_PARAMETER_DICTIONARY.find((d) => d.key === candidate);
    if (exactKeyMatch) return exactKeyMatch;

    const aliasMatch = SOIL_PARAMETER_DICTIONARY.find((d) =>
      d.aliases.some((alias) => candidate === alias || candidate.includes(`(${alias})`))
    );
    if (aliasMatch) return aliasMatch;
  }

  return null;
}

export function normalizeUnit(rawUnit) {
  if (!rawUnit || typeof rawUnit !== 'string') {
    return { unit: null, isKnown: false };
  }
  const trimmed = rawUnit.trim();
  const normalized = UNIT_ALIASES[trimmed.toLowerCase()];
  if (normalized) {
    return { unit: normalized, isKnown: true };
  }
  if (SUPPORTED_UNITS.includes(trimmed)) {
    return { unit: trimmed, isKnown: true };
  }
  return { unit: trimmed, isKnown: false };
}
