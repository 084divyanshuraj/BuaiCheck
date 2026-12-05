import type { Crop, PreviousCrop, RainLevel, SoilState } from './assess';

export type ScreenId =
  | 'home'
  | 'field'
  | 'test'
  | 'count'
  | 'card'
  | 'passport'
  | 'batches';

export interface SeedPoint {
  x: number;
  y: number;
  sprouted: boolean;
}

export interface AppState {
  crop: Crop;
  previousCrop: PreviousCrop;
  rain: RainLevel;
  soil: SoilState;
  testStartDate: string;
  countDate: string;
  brand: string;
  lotNumber: string;
  sprouted: number;
  total: number;
  plannedKg: number;
  countMethod: 'hand' | 'photo';
  photoDataUrl: string | null;
  points: SeedPoint[];
  confidence: number | null;
  aiNote: string | null;
  isSample: boolean;
}

export function addDaysIso(dateIso: string, days: number): string {
  const parts = dateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return dateIso;
  }
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + days));
  return d.toISOString().slice(0, 10);
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function defaultCountDays(crop: Crop): number {
  return crop === 'Wheat' ? 7 : 5;
}

export function defaultPlannedKg(crop: Crop): number {
  if (crop === 'Maize') return 20;
  if (crop === 'Rice') return 35;
  return 40;
}

export function createInitialState(): AppState {
  const start = todayIso();
  return {
    crop: 'Rice',
    previousCrop: 'Wheat',
    rain: 'Normal',
    soil: 'Moist',
    testStartDate: start,
    countDate: addDaysIso(start, 5),
    brand: '',
    lotNumber: '',
    sprouted: 84,
    total: 100,
    plannedKg: 35,
    countMethod: 'hand',
    photoDataUrl: null,
    points: [],
    confidence: null,
    aiNote: null,
    isSample: false,
  };
}

export function createSampleState(): AppState {
  const start = addDaysIso(todayIso(), -5);
  return {
    crop: 'Wheat',
    previousCrop: 'Wheat',
    rain: 'Less',
    soil: 'Moist',
    testStartDate: start,
    countDate: todayIso(),
    brand: 'Sabour Sample Seed',
    lotNumber: 'SAMPLE-BIH-2026',
    sprouted: 74,
    total: 100,
    plannedKg: 40,
    countMethod: 'hand',
    photoDataUrl: null,
    points: [],
    confidence: null,
    aiNote: null,
    isSample: true,
  };
}
