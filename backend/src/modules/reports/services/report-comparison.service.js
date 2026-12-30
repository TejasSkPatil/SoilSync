const CORE_PARAMETERS = [
  { key: 'nitrogen', label: 'Nitrogen (N)', isPh: false },
  { key: 'phosphorus', label: 'Phosphorus (P)', isPh: false },
  { key: 'potassium', label: 'Potassium (K)', isPh: false },
  { key: 'ph', label: 'Soil pH', isPh: true },
  { key: 'organicCarbon', label: 'Organic Carbon (OC)', isPh: false },
  { key: 'ec', label: 'Electrical Conductivity (EC)', isPh: false },
];

function indexMeasurements(report) {
  const map = new Map();
  const list = report.snapshot?.soilAnalysis?.measurements || [];
  for (const item of list) {
    const key = item?.key;
    if (key) {
      map.set(key, item);
    }
  }
  return map;
}

function getNumericValue(entry) {
  const raw = entry?.measurement?.value ?? entry?.value ?? null;
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : null;
}

function getUnit(entry) {
  return entry?.measurement?.unit ?? entry?.unit ?? null;
}

function getBasis(entry) {
  return entry?.measurement?.basis ?? entry?.basis ?? null;
}

function getMethod(entry) {
  return entry?.measurement?.method ?? entry?.method ?? null;
}

export function buildReportComparison(reportA, reportB) {
  const farmA = reportA.snapshot?.farmSummary || {};
  const farmB = reportB.snapshot?.farmSummary || {};

  const limitations = [];
  if (farmA.crop !== farmB.crop) {
    limitations.push(
      `Crops differ (${farmA.crop || 'unspecified'} vs ${farmB.crop || 'unspecified'}).`
    );
  }
  if (
    farmA.location?.district !== farmB.location?.district ||
    farmA.location?.state !== farmB.location?.state
  ) {
    limitations.push('Farm locations differ between the two reports.');
  }
  if (!reportA.analyzedAt || !reportB.analyzedAt) {
    limitations.push('One or both reports lack a confirmed analysis date.');
  }

  const mapA = indexMeasurements(reportA);
  const mapB = indexMeasurements(reportB);

  const rows = CORE_PARAMETERS.map((param) => {
    const entryA = mapA.get(param.key);
    const entryB = mapB.get(param.key);

    const valA = getNumericValue(entryA);
    const valB = getNumericValue(entryB);
    const unitA = getUnit(entryA);
    const unitB = getUnit(entryB);
    const basisA = getBasis(entryA);
    const basisB = getBasis(entryB);
    const methodA = getMethod(entryA);
    const methodB = getMethod(entryB);

    if (valA === null || valB === null) {
      return {
        key: param.key,
        label: param.label,
        valueA: valA,
        unitA,
        valueB: valB,
        unitB,
        comparable: false,
        difference: null,
        percentChange: null,
        incompatibilityReason: 'One or both reports do not have a verified measurement for this parameter.',
      };
    }

    if ((unitA || '') !== (unitB || '')) {
      return {
        key: param.key,
        label: param.label,
        valueA: valA,
        unitA,
        valueB: valB,
        unitB,
        comparable: false,
        difference: null,
        percentChange: null,
        incompatibilityReason: `These measurements cannot be directly compared due to differing units (${unitA || 'unspecified'} vs ${unitB || 'unspecified'}).`,
      };
    }

    if (basisA && basisB && basisA !== basisB) {
      return {
        key: param.key,
        label: param.label,
        valueA: valA,
        unitA,
        valueB: valB,
        unitB,
        comparable: false,
        difference: null,
        percentChange: null,
        incompatibilityReason: `These measurements cannot be directly compared due to differing measurement bases (${basisA} vs ${basisB}).`,
      };
    }

    if (methodA && methodB && methodA !== methodB) {
      return {
        key: param.key,
        label: param.label,
        valueA: valA,
        unitA,
        valueB: valB,
        unitB,
        comparable: false,
        difference: null,
        percentChange: null,
        incompatibilityReason: `These measurements cannot be directly compared due to differing laboratory methods (${methodA} vs ${methodB}).`,
      };
    }

    const difference = Number((valB - valA).toFixed(2));
    // Never compute percentage change for pH or when baseline is 0
    const percentChange =
      !param.isPh && valA !== 0
        ? Number((((valB - valA) / valA) * 100).toFixed(1))
        : null;

    return {
      key: param.key,
      label: param.label,
      valueA: valA,
      unitA,
      valueB: valB,
      unitB,
      comparable: true,
      difference,
      percentChange,
      incompatibilityReason: null,
    };
  });

  return {
    reports: [
      {
        reportId: reportA.reportId,
        title: reportA.title,
        crop: farmA.crop || null,
        location: farmA.location || null,
        analyzedAt: reportA.analyzedAt ? new Date(reportA.analyzedAt).toISOString() : null,
      },
      {
        reportId: reportB.reportId,
        title: reportB.title,
        crop: farmB.crop || null,
        location: farmB.location || null,
        analyzedAt: reportB.analyzedAt ? new Date(reportB.analyzedAt).toISOString() : null,
      },
    ],
    limitations,
    rows,
    advisory:
      'Comparison is descriptive only. Differences between two soil reports do not prove causality from a single fertilizer application.',
  };
}
