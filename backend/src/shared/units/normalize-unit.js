export const SUPPORTED_UNITS = [
  'kg/ha',
  'kg/acre',
  'ppm',
  'mg/kg',
  'g/kg',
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
  'g/kg': 'g/kg',
  'μs/cm': 'µS/cm',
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

export function normalizeUnit(raw) {
  const original = typeof raw === 'string' ? raw.trim() : '';
  if (!original) return { unit: null, isKnown: false };
  const key = original
    .normalize('NFC')
    .toLowerCase()
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s+/g, ' ');
  const isKnown = Object.hasOwn(UNIT_ALIASES, key);
  return { unit: isKnown ? UNIT_ALIASES[key] : original, isKnown };
}

export function isUnitCompatible(definition, normalizedUnit) {
  if (!definition) return false;
  return normalizedUnit === null
    ? !definition.requiresUnit
    : definition.supportedUnits.includes(normalizedUnit);
}
