import {
  SOIL_PARAMETER_DICTIONARY,
  getMissingParameters,
  resolveSoilParameterDefinition,
} from '../registry/soil-parameter.registry.js';
import { normalizeUnit } from '../../../shared/units/normalize-unit.js';

const MEASURED_TYPES = new Set([
  'measured',
  'available',
  'total',
  'exchangeable',
  'measurement',
  'result',
]);

export function getRegisteredChemicalParameters() {
  return SOIL_PARAMETER_DICTIONARY;
}

export function mapSampleToVerificationFields(sample) {
  if (!sample) {
    return {
      fields: [],
      duplicatesByKey: {},
      additionalParameters: [],
      missingParameters: getMissingParameters([]),
    };
  }

  const primaryByKey = new Map();
  const duplicatesByKey = {};
  const additionalParameters = [];

  for (const row of sample.parameters || []) {
    if (row.measurementType && !MEASURED_TYPES.has(row.measurementType)) {
      additionalParameters.push(row);
      continue;
    }

    const def = resolveSoilParameterDefinition(row.key, row.originalLabel);
    if (!def) {
      additionalParameters.push(row);
      continue;
    }

    const normalizedUnit = normalizeUnit(row.measurement?.unit ?? row.unit);
    const mappedRow = {
      ...row,
      key: def.key,
      displayName: row.fraction === 'total' ? row.originalLabel : def.displayName,
      symbol: def.symbol ?? null,
      unit: normalizedUnit.unit ?? row.unit ?? null,
      evidence: row.evidence ?? [],
    };

    if (!primaryByKey.has(def.key)) {
      primaryByKey.set(def.key, mappedRow);
    } else {
      if (!duplicatesByKey[def.key]) {
        duplicatesByKey[def.key] = [primaryByKey.get(def.key)];
      }
      duplicatesByKey[def.key].push(mappedRow);
    }
  }

  for (const extra of sample.additionalParameters || []) {
    additionalParameters.push(extra);
  }

  const fields = Array.from(primaryByKey.values());
  return {
    fields,
    duplicatesByKey,
    additionalParameters,
    missingParameters: getMissingParameters(fields),
  };
}
