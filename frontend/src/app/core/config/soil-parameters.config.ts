import { SoilParameter, SoilUnit } from '../../models';

export interface SoilParameterDefinition {
  key: string;
  label: string;
  symbol?: string;
  category: 'primary' | 'property' | 'secondary_micro';
  defaultUnit: SoilUnit;
  allowedUnits: readonly SoilUnit[];
  helperText: string;
  required?: boolean;
  min?: number;
  max?: number;
}

export const SOIL_PARAMETER_DEFINITIONS: readonly SoilParameterDefinition[] = [
  // Primary Nutrients
  {
    key: 'nitrogen',
    label: 'Nitrogen (Available N)',
    symbol: 'N',
    category: 'primary',
    defaultUnit: 'kg/ha',
    allowedUnits: ['kg/ha', 'kg/acre', 'ppm', 'mg/kg'],
    helperText: 'Listed as Available Nitrogen (N) on your Soil Health Card.',
    min: 0,
  },
  {
    key: 'phosphorus',
    label: 'Phosphorus (Available P / P₂O₅)',
    symbol: 'P',
    category: 'primary',
    defaultUnit: 'kg/ha',
    allowedUnits: ['kg/ha', 'kg/acre', 'ppm', 'mg/kg'],
    helperText: 'Check whether your report lists elemental P or P₂O₅; keep the original unit.',
    min: 0,
  },
  {
    key: 'potassium',
    label: 'Potassium (Available K / K₂O)',
    symbol: 'K',
    category: 'primary',
    defaultUnit: 'kg/ha',
    allowedUnits: ['kg/ha', 'kg/acre', 'ppm', 'mg/kg'],
    helperText: 'Check whether your report lists elemental K or K₂O; keep the original unit.',
    min: 0,
  },
  // Soil Properties
  {
    key: 'ph',
    label: 'Soil pH',
    symbol: 'pH',
    category: 'property',
    defaultUnit: 'pH',
    allowedUnits: ['pH'],
    helperText: 'Measures soil acidity or alkalinity on a 0–14 scale (neutral is ~6.5–7.5).',
    min: 0,
    max: 14,
  },
  {
    key: 'organic_carbon',
    label: 'Organic Carbon (OC)',
    symbol: 'OC',
    category: 'property',
    defaultUnit: '%',
    allowedUnits: ['%', 'kg/ha'],
    helperText: 'Indicates soil organic matter, usually reported as percentage (%).',
    min: 0,
  },
  {
    key: 'electrical_conductivity',
    label: 'Electrical Conductivity (EC)',
    symbol: 'EC',
    category: 'property',
    defaultUnit: 'dS/m',
    allowedUnits: ['dS/m'],
    helperText: 'Measures soil salinity, typically listed in dS/m.',
    min: 0,
  },
  {
    key: 'soil_moisture',
    label: 'Soil Moisture (Optional)',
    category: 'property',
    defaultUnit: '%',
    allowedUnits: ['%'],
    helperText: 'Optional field moisture percentage if measured during sampling.',
    min: 0,
    max: 100,
  },
  // Secondary & Micronutrients (Optional)
  {
    key: 'sulphur',
    label: 'Sulphur (S)',
    symbol: 'S',
    category: 'secondary_micro',
    defaultUnit: 'ppm',
    allowedUnits: ['ppm', 'mg/kg', 'kg/ha'],
    helperText: 'Available Sulphur, usually in ppm or mg/kg.',
    min: 0,
  },
  {
    key: 'zinc',
    label: 'Zinc (Zn)',
    symbol: 'Zn',
    category: 'secondary_micro',
    defaultUnit: 'ppm',
    allowedUnits: ['ppm', 'mg/kg'],
    helperText: 'DTPA-extractable Zinc, typically reported in ppm or mg/kg.',
    min: 0,
  },
  {
    key: 'iron',
    label: 'Iron (Fe)',
    symbol: 'Fe',
    category: 'secondary_micro',
    defaultUnit: 'ppm',
    allowedUnits: ['ppm', 'mg/kg'],
    helperText: 'Available Iron, typically reported in ppm or mg/kg.',
    min: 0,
  },
  {
    key: 'boron',
    label: 'Boron (B)',
    symbol: 'B',
    category: 'secondary_micro',
    defaultUnit: 'ppm',
    allowedUnits: ['ppm', 'mg/kg'],
    helperText: 'Hot-water soluble Boron in ppm or mg/kg.',
    min: 0,
  },
  {
    key: 'copper',
    label: 'Copper (Cu)',
    symbol: 'Cu',
    category: 'secondary_micro',
    defaultUnit: 'ppm',
    allowedUnits: ['ppm', 'mg/kg'],
    helperText: 'Available Copper in ppm or mg/kg.',
    min: 0,
  },
  {
    key: 'manganese',
    label: 'Manganese (Mn)',
    symbol: 'Mn',
    category: 'secondary_micro',
    defaultUnit: 'ppm',
    allowedUnits: ['ppm', 'mg/kg'],
    helperText: 'Available Manganese in ppm or mg/kg.',
    min: 0,
  },
];

export function createEmptySoilParameters(): SoilParameter[] {
  return SOIL_PARAMETER_DEFINITIONS.map((def) => ({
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
