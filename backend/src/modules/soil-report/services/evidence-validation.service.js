import { AppError, ERROR_CODES, HTTP_STATUS } from '../../../shared/index.js';
import { resolveParameterByAlias } from '../registry/soil-parameter.registry.js';

const QUALIFIER_REGEX = /^(<=|>=|[<>≤≥])\s*(.+)$/;
const RANGE_REGEX = /^\d+(?:\.\d+)?\s*[-–—to]+\s*\d+(?:\.\d+)?$/i;
const ND_REGEX = /^(?:nd|n\.d\.|not\s*detected|below\s*detection(?:\s*limit)?|bdl)$/i;
const TRACE_REGEX = /^trace$/i;

function resolveCellOrThrow(cellId, cellMap, stats) {
  if (!cellId) return null;
  const cell = cellMap.get(cellId);
  if (!cell) {
    stats.rejectedEvidenceCount += 1;
    throw new AppError(
      `Invalid source cell reference: ${cellId}`,
      HTTP_STATUS.UNPROCESSABLE_ENTITY,
      ERROR_CODES.INVALID_SOURCE_REFERENCE,
    );
  }
  return cell;
}

function buildEvidenceEntry(cell, role, evidenceCounter) {
  if (!cell) return null;
  return {
    evidenceId: `ev-${cell.pageNumber}-${cell.shortId}-${evidenceCounter.next()}`,
    cellId: cell.originalCellId || cell.shortId,
    role,
    pageNumber: cell.pageNumber,
    originalText: String(cell.originalText || '').slice(0, 256),
    boundingBox: cell.boundingBox ?? null,
    coordinateSystem: 'normalized',
    origin: 'top-left',
    rotation: cell.rotation ?? 0,
    ocrConfidence: cell.ocrConfidence ?? null,
  };
}

function extractSpanText(cellText, span) {
  if (!span) return cellText;
  const trimmedCell = String(cellText || '').trim();
  const trimmedSpan = String(span).trim();
  if (!trimmedSpan) return trimmedCell;
  if (!trimmedCell.includes(trimmedSpan)) {
    return null;
  }
  return trimmedSpan;
}

function parseValueFromOcrText(rawText, declaredQualifier = null) {
  if (rawText === null || rawText === undefined) {
    return { rawValue: null, numericValue: null, qualifier: declaredQualifier ?? null, isRange: false };
  }
  const trimmed = String(rawText).trim();
  if (!trimmed || trimmed === '-' || trimmed === '--' || trimmed.toLowerCase() === 'null') {
    return { rawValue: null, numericValue: null, qualifier: declaredQualifier ?? null, isRange: false };
  }
  if (ND_REGEX.test(trimmed)) {
    return { rawValue: trimmed, numericValue: null, qualifier: 'ND', isRange: false };
  }
  if (TRACE_REGEX.test(trimmed)) {
    return { rawValue: trimmed, numericValue: null, qualifier: 'trace', isRange: false };
  }
  if (RANGE_REGEX.test(trimmed)) {
    return { rawValue: trimmed, numericValue: null, qualifier: null, isRange: true };
  }

  const qMatch = trimmed.match(QUALIFIER_REGEX);
  const qualifier = qMatch ? qMatch[1] : declaredQualifier ?? null;
  const numericCandidate = (qMatch ? qMatch[2] : trimmed).replace(/,/g, '').trim();

  // Extract leading/exact number if unit is attached (e.g., "245 kg/ha" or "0.72%")
  const numMatch = numericCandidate.match(/^(-?\d+(?:\.\d+)?)/);
  if (numMatch) {
    const num = Number(numMatch[1]);
    if (Number.isFinite(num)) {
      return {
        rawValue: trimmed,
        numericValue: num,
        qualifier,
        isRange: false,
      };
    }
  }

  return { rawValue: trimmed, numericValue: null, qualifier, isRange: false };
}

function inferMeasurementType(measurement, labelCell, valueCell, isRange) {
  const headerHint = `${valueCell?.headerText || ''} ${labelCell?.originalText || ''}`.toLowerCase();
  if (measurement.measurementType && measurement.measurementType !== 'measured') {
    return measurement.measurementType;
  }
  if (/\b(reference|ideal|normal\s*range|range)\b/i.test(headerHint) || isRange) {
    return 'reference';
  }
  if (/\b(recommended|recommendation|dose|fertili[sz]er|dap|urea|mop)\b/i.test(headerHint)) {
    return 'recommended';
  }
  if (/\b(status|rating|interpretation|classification)\b/i.test(headerHint)) {
    return 'status';
  }
  return 'measured';
}

export function verifyAndBuildExtractionCandidate({
  nvidiaOutput,
  cellMap,
  documentPageCount = 1,
}) {
  const stats = { rejectedEvidenceCount: 0 };
  const warnings = [...(nvidiaOutput.warnings || [])];
  let nextEv = 1;
  const evidenceCounter = { next: () => nextEv++ };

  const documentType =
    nvidiaOutput.documentType === 'soil_report'
      ? 'soil_test_report'
      : nvidiaOutput.documentType;

  const samples = (nvidiaOutput.samples || []).map((sample, idx) => {
    const sampleHeaderCell = resolveCellOrThrow(sample.sampleHeaderCellId, cellMap, stats);
    const parameters = [];

    for (const item of sample.measurements || []) {
      const labelCell = resolveCellOrThrow(item.labelCellId, cellMap, stats);
      const extraLabelCells = (item.extraLabelCellIds || []).map((id) =>
        resolveCellOrThrow(id, cellMap, stats),
      );
      const valueCell = resolveCellOrThrow(item.valueCellId, cellMap, stats);
      const unitCell = resolveCellOrThrow(item.unitCellId, cellMap, stats);
      const basisCell = resolveCellOrThrow(item.basisCellId, cellMap, stats);
      const statusCell = resolveCellOrThrow(item.statusCellId, cellMap, stats);

      // Verify optional header refs exist if provided
      resolveCellOrThrow(item.tableHeaderCellId, cellMap, stats);
      resolveCellOrThrow(item.sampleHeaderCellId, cellMap, stats);
      resolveCellOrThrow(item.unitHeaderCellId, cellMap, stats);

      const combinedLabel = [labelCell, ...extraLabelCells]
        .filter(Boolean)
        .map((c) => c.originalText.trim())
        .join(' ')
        .trim();

      let spanMismatch = false;
      let resolvedValueText = valueCell ? valueCell.originalText : null;
      if (valueCell && item.valueTextSpan) {
        const extracted = extractSpanText(valueCell.originalText, item.valueTextSpan);
        if (extracted === null) {
          spanMismatch = true;
          resolvedValueText = valueCell.originalText;
        } else {
          resolvedValueText = extracted;
        }
      }

      let resolvedUnitText = unitCell ? unitCell.originalText.trim() : null;
      if (unitCell && item.unitTextSpan) {
        const extractedUnit = extractSpanText(unitCell.originalText, item.unitTextSpan);
        if (extractedUnit === null) {
          spanMismatch = true;
        } else {
          resolvedUnitText = extractedUnit;
        }
      }
      if (resolvedUnitText === '-' || resolvedUnitText === '--' || resolvedUnitText === '') {
        resolvedUnitText = null;
      }

      const parsedVal = parseValueFromOcrText(resolvedValueText, item.qualifier);
      const measurementType = inferMeasurementType(item, labelCell, valueCell, parsedVal.isRange);

      // Verify canonical parameter key against Phase 12.2 registry; never trust arbitrary AI keys
      const aliasLookup = resolveParameterByAlias(item.parameterKey, { measurement: true });
      const labelLookup = resolveParameterByAlias(combinedLabel, { measurement: true });
      const resolvedKey =
        aliasLookup.definition?.key ?? labelLookup.definition?.key ?? null;

      const evidence = [];
      const seenCellRoles = new Set();
      const addEv = (cell, role) => {
        if (!cell) return;
        const key = `${cell.shortId}:${role}`;
        if (seenCellRoles.has(key)) return;
        seenCellRoles.add(key);
        evidence.push(buildEvidenceEntry(cell, role, evidenceCounter));
      };

      addEv(labelCell, 'name');
      extraLabelCells.forEach((c) => addEv(c, 'name'));
      addEv(valueCell, 'value');
      addEv(unitCell, 'unit');
      addEv(sampleHeaderCell, 'sample');
      addEv(basisCell, 'basis');

      const sourcePage =
        valueCell?.pageNumber ?? labelCell?.pageNumber ?? Math.min(1, documentPageCount);

      parameters.push({
        key: resolvedKey,
        originalLabel: combinedLabel || item.parameterKey,
        rawValue: parsedVal.rawValue,
        numericValue: parsedVal.numericValue,
        originalUnit: resolvedUnitText,
        basis: item.basis ?? (basisCell ? basisCell.originalText.trim() : null),
        measurementType,
        qualifier: parsedVal.qualifier,
        laboratoryStatus:
          item.laboratoryStatus ?? (statusCell ? statusCell.originalText.trim() : null),
        sourcePage,
        unreadableOrAmbiguous: Boolean(item.reviewRequired || spanMismatch || parsedVal.isRange),
        confidence: null, // Never fabricate AI confidence scores
        evidence,
      });
    }

    for (const unknown of nvidiaOutput.unrecognizedMeasurements || []) {
      if (unknown.sampleRef && unknown.sampleRef !== sample.sampleRef) continue;
      const labelCell = resolveCellOrThrow(unknown.labelCellId, cellMap, stats);
      const valueCell = resolveCellOrThrow(unknown.valueCellId, cellMap, stats);
      const unitCell = resolveCellOrThrow(unknown.unitCellId, cellMap, stats);
      const parsedVal = parseValueFromOcrText(valueCell ? valueCell.originalText : null);

      const evidence = [
        buildEvidenceEntry(labelCell, 'name', evidenceCounter),
        buildEvidenceEntry(valueCell, 'value', evidenceCounter),
        buildEvidenceEntry(unitCell, 'unit', evidenceCounter),
      ].filter(Boolean);

      parameters.push({
        key: null,
        originalLabel: labelCell?.originalText?.trim() || 'Unknown parameter',
        rawValue: parsedVal.rawValue,
        numericValue: parsedVal.numericValue,
        originalUnit: unitCell?.originalText?.trim() || null,
        basis: null,
        measurementType: 'measured',
        qualifier: parsedVal.qualifier,
        laboratoryStatus: null,
        sourcePage: valueCell?.pageNumber ?? labelCell?.pageNumber ?? 1,
        unreadableOrAmbiguous: true,
        confidence: null,
        evidence,
      });
    }

    return {
      sampleIndex: idx + 1,
      sampleLabel: sample.sampleLabel ?? sample.sampleRef,
      parameters,
    };
  });

  return {
    data: {
      documentType,
      language: nvidiaOutput.language ?? null,
      reportMetadata: nvidiaOutput.reportMetadata ?? null,
      samples,
    },
    warnings: warnings.slice(0, 20),
    rejectedEvidenceCount: stats.rejectedEvidenceCount,
  };
}
