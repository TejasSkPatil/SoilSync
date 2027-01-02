import registry from '../../../../../contracts/soil-parameters.json';
import { SoilParameter, SoilUnit } from '../../models';

export interface SoilParameterDefinition {
  key: string;
  showByDefault: boolean;
  label: string;
  symbol?: string;
  category: 'primary' | 'property' | 'secondary' | 'micronutrient' | 'additional';
  defaultUnit: SoilUnit;
  allowedUnits: readonly SoilUnit[];
  helperText: string;
  required?: boolean;
  min?: number;
  max?: number;
}

export const SOIL_PARAMETER_DEFINITIONS: readonly SoilParameterDefinition[] = registry
  .filter((item) => item.isNumeric)
  .sort((a, b) => a.displayOrder - b.displayOrder)
  .map((item) => ({
    key: item.key,
    showByDefault: item.showByDefault,
    label: item.displayName,
    symbol: item.symbol ?? undefined,
    category:
      item.category === 'primary' ||
      item.category === 'property' ||
      item.category === 'secondary' ||
      item.category === 'micronutrient'
        ? item.category
        : 'additional',
    defaultUnit: item.supportedUnits[0] as SoilUnit,
    allowedUnits: Object.freeze([...item.supportedUnits]) as readonly SoilUnit[],
    helperText: item.helperText,
    min: item.min,
    max: item.max,
  }));

export function createEmptySoilParameters(extraKeys?: ReadonlySet<string>): SoilParameter[] {
  return SOIL_PARAMETER_DEFINITIONS.filter(
    (def) => def.showByDefault || extraKeys?.has(def.key),
  ).map((def) => ({
    key: def.key,
    label: def.label,
    symbol: def.symbol,
    category: def.category,
    measurement: {
      value: null,
      unit: def.defaultUnit,
      originalValue: null,
      originalUnit: def.defaultUnit,
    },
    status: 'missing',
    allowedUnits: def.allowedUnits,
    helperText: def.helperText,
    required: def.required,
    min: def.min,
    max: def.max,
  }));
}
