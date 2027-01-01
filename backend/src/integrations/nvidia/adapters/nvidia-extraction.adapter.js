import { AppError, ERROR_CODES, HTTP_STATUS } from '../../../shared/index.js';
import { nvidiaExtractionResponseSchema } from '../nvidia.schema.js';
import { verifyAndBuildExtractionCandidate } from '../../../modules/soil-report/services/evidence-validation.service.js';

export function mergeChunkedNvidiaResponses(rawChunkOutputs) {
  if (!Array.isArray(rawChunkOutputs) || rawChunkOutputs.length === 0) {
    throw new AppError(
      'NVIDIA extraction returned no output chunks.',
      HTTP_STATUS.UNPROCESSABLE_ENTITY,
      ERROR_CODES.NVIDIA_INVALID_RESPONSE,
    );
  }

  const validatedChunks = rawChunkOutputs.map((raw) => {
    const parsed = nvidiaExtractionResponseSchema.safeParse(raw);
    if (!parsed.success) {
      throw new AppError(
        'NVIDIA extraction output failed schema validation.',
        HTTP_STATUS.UNPROCESSABLE_ENTITY,
        ERROR_CODES.NVIDIA_INVALID_RESPONSE,
      );
    }
    return parsed.data;
  });

  if (validatedChunks.length === 1) {
    return validatedChunks[0];
  }

  const first = validatedChunks[0];
  const sampleMap = new Map();
  const unrecognizedSeen = new Set();
  const unrecognizedMeasurements = [];
  const warnings = new Set(first.warnings || []);

  for (const chunk of validatedChunks) {
    for (const w of chunk.warnings || []) warnings.add(w);
    for (const sample of chunk.samples || []) {
      const key = sample.sampleRef;
      if (!sampleMap.has(key)) {
        sampleMap.set(key, {
          sampleRef: sample.sampleRef,
          sampleLabel: sample.sampleLabel ?? null,
          sampleHeaderCellId: sample.sampleHeaderCellId ?? null,
          measurements: [],
          _seenMeasurements: new Set(),
        });
      }
      const target = sampleMap.get(key);
      for (const m of sample.measurements || []) {
        const dedupeKey = `${m.parameterKey}:${m.labelCellId}:${m.valueCellId || ''}`;
        if (!target._seenMeasurements.has(dedupeKey)) {
          target._seenMeasurements.add(dedupeKey);
          target.measurements.push(m);
        }
      }
    }

    for (const u of chunk.unrecognizedMeasurements || []) {
      const uKey = `${u.sampleRef || ''}:${u.labelCellId}:${u.valueCellId || ''}`;
      if (!unrecognizedSeen.has(uKey)) {
        unrecognizedSeen.add(uKey);
        unrecognizedMeasurements.push(u);
      }
    }
  }

  const mergedSamples = Array.from(sampleMap.values()).map(
    ({ _seenMeasurements, ...rest }) => rest,
  );

  return {
    documentType: first.documentType,
    language: first.language ?? null,
    reportMetadata: first.reportMetadata ?? null,
    samples: mergedSamples,
    unrecognizedMeasurements,
    warnings: Array.from(warnings).slice(0, 25),
  };
}

export function adaptNvidiaExtractionResult({ rawChunkOutputs, contextData }) {
  const merged = mergeChunkedNvidiaResponses(rawChunkOutputs);
  if (contextData.truncated) {
    merged.warnings = [
      ...(merged.warnings || []),
      'Document exceeded maximum context chunks; partial extraction returned.',
    ].slice(0, 25);
  }
  return verifyAndBuildExtractionCandidate({
    nvidiaOutput: merged,
    cellMap: contextData.cellMap,
    documentPageCount: contextData.pageCount,
  });
}
