import {
  EXTRACTION_STATUS as status,
  VERIFICATION_STATUS as verification,
  getMissingParameters,
  normalizeUnit,
  resolveSoilParameterDefinition,
} from './soil-report.constants.js';
import { validateMeasurementValue } from './soil-report.validation.js';

function readingRole(row) {
  const type = row.measurementType?.trim().toLowerCase();
  if (
    type &&
    !['measured', 'measurement', 'result', 'available', 'total', 'exchangeable'].includes(type)
  )
    return type;
  if (/\b(recommended|recommendation|dose|fertili[sz]er|dap|urea|mop)\b/i.test(row.originalLabel))
    return 'recommended';
  if (/\b(reference|range|normal range)\b/i.test(row.originalLabel)) return 'reference';
  return 'measured';
}

function chemicalBasis(row) {
  const label = row.originalLabel.toLowerCase();
  const notation = [label, row.key, row.basis].join(' ');
  const oxide = /p(?:2o5|₂o₅)/i.test(notation)
    ? 'P2O5'
    : /k(?:2o|₂o)/i.test(notation)
      ? 'K2O'
      : null;
  const fraction =
    /\b(total|available|exchangeable)\b/.exec(label)?.[1] ??
    /^(total|available|exchangeable)$/i.exec(row.measurementType ?? '')?.[1].toLowerCase() ??
    /^(total|available|exchangeable)$/i.exec(row.basis ?? '')?.[1].toLowerCase() ??
    null;
  return { basis: oxide ?? row.basis ?? fraction, fraction, originalBasis: row.basis ?? null };
}

function mapReading(row, sampleId, position, seen) {
  const measurementType = readingRole(row);
  const def = resolveSoilParameterDefinition(row.key, row.originalLabel);
  const key = def?.key ?? row.originalLabel.trim().toLowerCase().replace(/\s+/g, '_');

  const originalUnit = row.originalUnit ?? null;
  const unitInfo = normalizeUnit(originalUnit);
  const { unit } = unitInfo;
  const { basis, fraction, originalBasis } = chemicalBasis(row);
  const incompatibleBasis =
    ['P2O5', 'K2O', 'P', 'K', 'N', 'OC', 'OM'].includes(basis) &&
    !def?.supportedBases.includes(basis);
  const additional = !def || measurementType !== 'measured' || incompatibleBasis;
  const qualifier = row.qualifier ?? row.rawValue?.trim().match(/^(?:<=|>=|[<>≤≥])/)?.[0] ?? null;
  const raw = row.rawValue?.trim();
  const numericText =
    qualifier && raw?.startsWith(qualifier) ? raw.slice(qualifier.length).trim() : raw;
  const value = row.numericValue ?? (numericText || null);
  const check = validateMeasurementValue(key, value, originalUnit, def, unitInfo);
  const warnings = [...check.warnings, ...check.errors];
  if (additional)
    warnings.push('Unrecognized, incompatible or non-measurement row excluded from soil readings.');
  if (row.unreadableOrAmbiguous) warnings.push('Check this unclear reading against the report.');
  if (!additional && seen.has(key)) {
    const message = 'Duplicate measurement in this sample. Confirm the intended reading.';
    warnings.push(message);
    const first = seen.get(key);
    if (!first.warnings.includes(message)) first.warnings.push(message);
  }
  if (fraction === 'total')
    warnings.push('Total nutrient content differs from available nutrient content.');
  if (originalBasis && basis !== originalBasis && originalBasis !== fraction) {
    warnings.push('Check conflicting chemical basis information.');
  }
  const verificationStatus =
    value === null
      ? verification.MISSING
      : !check.valid
        ? verification.INVALID
        : warnings.length
          ? verification.AMBIGUOUS
          : verification.UNVERIFIED;
  if (value === null) warnings.push('This measurement was not found or could not be read.');
  const originalValue =
    def?.isNumeric && value !== null && check.valid ? Number(value) : (row.numericValue ?? null);
  const parameter = {
    sampleId,
    readingId: sampleId + '-reading-' + position,
    key,
    displayName: fraction === 'total' ? row.originalLabel : (def?.displayName ?? row.originalLabel),
    symbol: def?.symbol ?? null,
    originalLabel: row.originalLabel,
    rawValue: row.rawValue ?? (value === null ? null : String(value)),
    value,
    unit: key === 'ph' && !unit ? 'pH' : unit,
    originalUnit,
    basis,
    fraction,
    originalBasis,
    measurementType,
    qualifier,
    measurement: {
      value: originalValue,
      unit,
      originalValue,
      originalValueText: row.rawValue ?? null,
      originalUnit,
      basis,
      fraction,
      qualifier,
    },
    laboratoryStatus: row.laboratoryStatus ?? null,
    sourcePage: row.sourcePage ?? null,
    source: 'provider_extracted',
    confidence: row.confidence ?? null,
    mappingConfidence: null,
    evidence: row.evidence ?? [],
    verificationStatus,
    warnings,
  };
  if (!additional && !seen.has(key)) seen.set(key, parameter);
  return { additional, parameter };
}

function mapSample(sample, index) {
  const sampleIndex = sample.sampleIndex ?? index + 1;
  const sampleId = 'sample-' + sampleIndex;
  const seen = new Map();
  const parameters = [],
    additionalParameters = [];
  for (const [i, row] of sample.parameters.entries()) {
    const { additional, parameter } = mapReading(row, sampleId, i + 1, seen);
    (additional ? additionalParameters : parameters).push(parameter);
  }
  const missingParameters = getMissingParameters(parameters);
  const warnings = [];
  if (missingParameters.length || parameters.some((p) => p.warnings.length))
    warnings.push('Some soil readings are missing or require review.');
  if (additionalParameters.length)
    warnings.push('Additional rows were excluded from the measured values.');
  return {
    sampleId,
    sampleIndex,
    sampleLabel: sample.sampleLabel ?? 'Sample ' + sampleIndex,
    parameters,
    additionalParameters,
    missingParameters,
    warnings,
  };
}

export function mapExtractionResult(data, warnings = []) {
  const unsupported = data.documentType === 'unsupported_document';
  const samples = unsupported ? [] : data.samples.map(mapSample);
  const detected = samples.some((s) => s.parameters.some((p) => p.value !== null));
  const extractionStatus = unsupported
    ? status.UNSUPPORTED
    : !detected
      ? status.FAILED
      : warnings.length || samples.some((s) => s.warnings.length)
        ? status.NEEDS_REVIEW
        : status.EXTRACTED;
  return {
    schemaVersion: '2.0',
    documentType: data.documentType,
    language: data.language ?? null,
    extractionStatus,
    warnings,
    samples,
    reportMetadata: {
      sampleDate: null,
      reportDate: null,
      laboratoryName: null,
      reportNumber: null,
      testingMethod: null,
      samplingDepth: null,
      cropMentioned: null,
      ...data.reportMetadata,
    },
  };
}

// Compatibility for existing mapper consumers.
export { mapExtractionResult as mapGeminiExtractionToResponse };
