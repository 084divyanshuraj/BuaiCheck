import type { AssessResult, PreviousCrop, RainLevel, SoilState } from './assess';

export interface SavedLotCheck {
  id: string;
  savedAt: string;
  crop: AssessResult['crop'];
  previousCrop: PreviousCrop;
  rain: RainLevel;
  soil: SoilState;
  brand: string;
  lotNumber: string;
  countDate: string;
  sprouted: number;
  total: number;
  germinationPct: number;
  plannedKg: number;
  adjustedKg: number | null;
  status: AssessResult['status'];
  tone: AssessResult['tone'];
}

const HISTORY_KEY = 'buaicheck:history:v1';
const MAX_ITEMS = 8;

export function listLotChecks(storage?: Storage): SavedLotCheck[] {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  if (!store) return [];
  try {
    const raw = store.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedLotCheck[]) : [];
  } catch {
    return [];
  }
}

export function saveLotCheck(
  entry: Omit<SavedLotCheck, 'id' | 'savedAt'>,
  storage?: Storage
): SavedLotCheck[] {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  const current = listLotChecks(store);
  const item: SavedLotCheck = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    savedAt: new Date().toISOString(),
  };
  const next = [item, ...current].slice(0, MAX_ITEMS);
  if (store) {
    try {
      store.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }
  return next;
}

export function deleteLotCheck(id: string, storage?: Storage): SavedLotCheck[] {
  const store = storage ?? (typeof window !== 'undefined' ? window.localStorage : undefined);
  const next = listLotChecks(store).filter((item) => item.id !== id);
  if (store) {
    try {
      store.setItem(HISTORY_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }
  return next;
}

export function pickBestLotCheck(items: SavedLotCheck[]): SavedLotCheck | null {
  if (items.length < 2) return null;
  const eligible = items.filter((item) => item.germinationPct >= 60);
  const pool = eligible.length > 0 ? eligible : items;
  return pool.reduce((best, cur) =>
    cur.germinationPct > best.germinationPct ? cur : best
  );
}
