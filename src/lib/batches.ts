import type { Crop, SowingStatus, StatusTone } from './assess';
import type { SavedLotCheck } from './history';

export interface TestedBatch {
  id: string;
  crop: Crop;
  brand: string;
  lotNumber: string;
  testDate: string;
  sprouted: number;
  total: number;
  germinationPct: number;
  status: SowingStatus;
  isSample: boolean;
  createdAt: string;
}

const CACHE_KEY = 'buaicheck:batches-cache:v1';

export const OFFLINE_DEMO_BATCHES: TestedBatch[] = [
  {
    id: 'demo-bih-wheat-1',
    crop: 'Wheat',
    brand: 'Sabour Sample Seed',
    lotNumber: 'SAMPLE-BIH-2026',
    testDate: '2026-12-03',
    sprouted: 74,
    total: 100,
    germinationPct: 74,
    status: 'Increase Seed Rate',
    isSample: true,
    createdAt: '2026-12-03T08:00:00.000Z',
  },
  {
    id: 'demo-bih-rice-2',
    crop: 'Rice',
    brand: 'Swarna Sub-1 (Sample)',
    lotNumber: 'SAMPLE-PAT-104',
    testDate: '2026-12-02',
    sprouted: 86,
    total: 100,
    germinationPct: 86,
    status: 'Sow Normally',
    isSample: true,
    createdAt: '2026-12-02T09:30:00.000Z',
  },
  {
    id: 'demo-bih-maize-3',
    crop: 'Maize',
    brand: 'DHM-117 Hybrid (Sample)',
    lotNumber: 'SAMPLE-BGP-09',
    testDate: '2026-12-01',
    sprouted: 92,
    total: 100,
    germinationPct: 92,
    status: 'Sow Normally',
    isSample: true,
    createdAt: '2026-12-01T10:15:00.000Z',
  },
  {
    id: 'demo-bih-wheat-4',
    crop: 'Wheat',
    brand: 'Old Stored Bag (Sample)',
    lotNumber: 'SAMPLE-GYA-51',
    testDate: '2026-11-29',
    sprouted: 52,
    total: 100,
    germinationPct: 52,
    status: 'Do Not Sow This Seed',
    isSample: true,
    createdAt: '2026-11-29T11:00:00.000Z',
  },
];

export function statusTone(status: SowingStatus): StatusTone {
  if (status === 'Do Not Sow This Seed') return 'danger';
  if (status === 'Hold and Fix Field') return 'soil';
  if (status === 'Increase Seed Rate') return 'wheat';
  return 'green';
}

export function filterBatches(
  batches: TestedBatch[],
  query: string,
  cropFilter: 'All' | Crop
): TestedBatch[] {
  const q = query.trim().toLowerCase();
  return batches.filter((b) => {
    if (cropFilter !== 'All' && b.crop !== cropFilter) return false;
    if (!q) return true;
    const hay = `${b.lotNumber} ${b.brand} ${b.crop} ${b.status}`.toLowerCase();
    return hay.includes(q);
  });
}

export function mergeBatches(
  serverBatches: TestedBatch[],
  localChecks: SavedLotCheck[]
): TestedBatch[] {
  const seen = new Set<string>();
  const out: TestedBatch[] = [];

  for (const c of localChecks) {
    if (!c.lotNumber.trim()) continue;
    const key = `${c.crop}|${c.lotNumber.trim().toLowerCase()}|${c.countDate}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      id: c.id,
      crop: c.crop,
      brand: c.brand || 'My saved bag',
      lotNumber: c.lotNumber,
      testDate: c.countDate,
      sprouted: c.sprouted,
      total: c.total,
      germinationPct: c.germinationPct,
      status: c.status,
      isSample: false,
      createdAt: c.savedAt,
    });
  }

  for (const b of serverBatches) {
    const key = `${b.crop}|${b.lotNumber.trim().toLowerCase()}|${b.testDate}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(b);
  }

  return out;
}

export function loadCachedBatches(): TestedBatch[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return OFFLINE_DEMO_BATCHES;
  }
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return OFFLINE_DEMO_BATCHES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0
      ? (parsed as TestedBatch[])
      : OFFLINE_DEMO_BATCHES;
  } catch {
    return OFFLINE_DEMO_BATCHES;
  }
}

export function saveCachedBatches(batches: TestedBatch[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(batches.slice(0, 100)));
  } catch {
    // Ignore storage errors
  }
}

export async function fetchTestedBatches(): Promise<{
  batches: TestedBatch[];
  fromServer: boolean;
}> {
  try {
    const res = await fetch('/api/batches');
    if (!res.ok) throw new Error('Failed to load batches');
    const data = (await res.json()) as { batches?: TestedBatch[] };
    const list = Array.isArray(data.batches) ? data.batches : OFFLINE_DEMO_BATCHES;
    saveCachedBatches(list);
    return { batches: list, fromServer: true };
  } catch {
    return { batches: loadCachedBatches(), fromServer: false };
  }
}

export async function publishTestedBatch(payload: {
  crop: Crop;
  brand: string;
  lotNumber: string;
  testDate: string;
  sprouted: number;
  total: number;
  status: SowingStatus;
  isSample: boolean;
}): Promise<TestedBatch> {
  const res = await fetch('/api/batches', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = (await res.json().catch(() => null)) as
    | { batch?: TestedBatch; error?: string }
    | null;
  if (!res.ok || !data?.batch) {
    throw new Error(data?.error || 'Could not share batch right now.');
  }
  return data.batch;
}
