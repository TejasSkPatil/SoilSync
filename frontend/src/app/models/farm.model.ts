export type CropId = 'maize' | 'wheat' | 'rice' | 'soybean' | 'cotton';

export interface Crop {
  id: CropId;
  name: string;
  localName: string;
  seasonHint: string;
  imagePath: string;
  supportStatus: 'supported' | 'planned';
}

export type AreaUnit = 'acres' | 'hectares';

export interface FarmLocation {
  state: string;
  district: string;
  village?: string;
}

export interface FertilizerHistoryEntry {
  applied: 'yes' | 'no' | 'not_sure';
  fertilizerName?: string;
  quantity?: number | null;
  unit?: string;
  appliedPeriod?: string;
}

export interface OrganicManureEntry {
  applied: 'yes' | 'no' | 'not_sure';
  manureType?: string;
  quantity?: number | null;
  unit?: string;
}

export interface FarmDetails {
  crop: CropId | null;
  area: number | null;
  areaUnit: AreaUnit;
  location: FarmLocation;
  season: string;
  soilTexture: string;
  soilClassification?: string;
  irrigationMethod: string;
  previousCrop: string;
  fertilizerHistory: FertilizerHistoryEntry;
  organicManure: OrganicManureEntry;
  waterAvailability: string;
  farmingProblems: string[];
  expectedYield: number | null;
  expectedYieldUnit: string;
  expectedYieldNotSure?: boolean;
}
