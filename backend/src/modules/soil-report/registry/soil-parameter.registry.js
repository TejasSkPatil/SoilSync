import registry from '../../../../../contracts/soil-parameters.json' with { type: 'json' };

function freezeTree(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freezeTree);
    Object.freeze(value);
  }
  return value;
}

export const SOIL_PARAMETER_DICTIONARY = freezeTree(registry);
const byKey = new Map(registry.map((def) => [def.key, def]));
const core = Object.freeze(
  registry.filter((def) => def.isCore).sort((a, b) => a.coreOrder - b.coreOrder),
);
export const CORE_SOIL_PARAMETER_KEYS = Object.freeze(core.map((def) => def.key));
export const getCoreParameters = () => core;
export const getParameterByKey = (key) => byKey.get(key) ?? null;
export const isSupportedParameter = (key) => byKey.has(key);
export const getParametersByCategory = (category) =>
  registry.filter((def) => def.category === category);
export const getSupportedUnits = (key) => byKey.get(key)?.supportedUnits ?? [];
export const getParameterDisplayName = (key) => byKey.get(key)?.displayName ?? null;
export const getParameterSymbol = (key) => byKey.get(key)?.symbol ?? null;
export function getMissingParameters(parameters) {
  const present = new Set(parameters.map((p) => p.key));
  return CORE_SOIL_PARAMETER_KEYS.filter((key) => !present.has(key));
}

// NFC retains subscripts and comparison signs. Only fold abbreviation punctuation.
function normalizeLabel(label) {
  return typeof label === 'string'
    ? label
        .normalize('NFC')
        .toLowerCase()
        .trim()
        .replace(/\./g, '')
        .replace(/[_\s]+/gu, ' ')
    : '';
}

const aliases = new Map();
for (const def of registry) {
  for (const label of [def.key, def.displayName, ...def.aliases]) {
    const token = normalizeLabel(label);
    if (!aliases.has(token)) aliases.set(token, new Set());
    aliases.get(token).add(def);
  }
}

export function resolveParameterByAlias(label, { measurement = false } = {}) {
  const token = normalizeLabel(label);
  const matches = aliases.get(token);
  if (!matches) return { status: 'unknown', definition: null };
  if (matches.size !== 1 || (token.length === 1 && !measurement)) {
    return { status: 'ambiguous', definition: null };
  }
  return { status: 'matched', definition: matches.values().next().value };
}

export function resolveSoilParameterDefinition(rawKey, originalLabel) {
  const key = resolveParameterByAlias(rawKey, { measurement: true });
  const label =
    originalLabel === rawKey ? key : resolveParameterByAlias(originalLabel, { measurement: true });
  if (key.status === 'ambiguous' || label.status === 'ambiguous') return null;
  if (key.definition && label.definition && key.definition !== label.definition) return null;
  return label.definition ?? key.definition;
}
