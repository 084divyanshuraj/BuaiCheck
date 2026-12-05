import type { Request, Response } from 'express';
import { createRateLimiter, HttpError } from './count.js';

export type BatchCrop = 'Rice' | 'Wheat' | 'Maize';
export type BatchStatus =
  | 'Do Not Sow This Seed'
  | 'Hold and Fix Field'
  | 'Increase Seed Rate'
  | 'Sow Normally';

export interface TestedBatch {
  id: string;
  crop: BatchCrop;
  brand: string;
  lotNumber: string;
  testDate: string;
  sprouted: number;
  total: number;
  germinationPct: number;
  status: BatchStatus;
  isSample: boolean;
  createdAt: string;
}

const VALID_CROPS = new Set<BatchCrop>(['Rice', 'Wheat', 'Maize']);
const VALID_STATUSES = new Set<BatchStatus>([
  'Do Not Sow This Seed',
  'Hold and Fix Field',
  'Increase Seed Rate',
  'Sow Normally',
]);

export const DEMO_BATCHES: TestedBatch[] = [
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

function cleanText(val: unknown, fallback: string, maxLen = 60): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.replace(/\s+/g, ' ').trim();
  return trimmed.length > 0 ? trimmed.slice(0, maxLen) : fallback;
}

export function validateBatchInput(body: unknown): Omit<TestedBatch, 'id' | 'createdAt'> {
  if (!body || typeof body !== 'object') {
    throw new HttpError(400, 'Invalid batch payload.');
  }
  const obj = body as Record<string, unknown>;
  if (!VALID_CROPS.has(obj.crop as BatchCrop)) {
    throw new HttpError(400, 'Crop must be Rice, Wheat, or Maize.');
  }
  if (!VALID_STATUSES.has(obj.status as BatchStatus)) {
    throw new HttpError(400, 'Invalid sowing status.');
  }

  const total = Number(obj.total);
  const sprouted = Number(obj.sprouted);
  if (!Number.isInteger(total) || total < 1 || total > 500) {
    throw new HttpError(400, 'Total seeds must be between 1 and 500.');
  }
  if (!Number.isInteger(sprouted) || sprouted < 0 || sprouted > total) {
    throw new HttpError(400, 'Sprouted seeds must be between 0 and total seeds.');
  }

  const lotNumber = cleanText(obj.lotNumber, '', 40);
  if (!lotNumber) {
    throw new HttpError(400, 'Enter a lot or batch number before sharing.');
  }

  const brand = cleanText(obj.brand, 'Farmer seed / unspecified', 60);
  const testDate = cleanText(obj.testDate, new Date().toISOString().slice(0, 10), 20);
  const germinationPct = Math.round((sprouted / total) * 1000) / 10;

  return {
    crop: obj.crop as BatchCrop,
    brand,
    lotNumber,
    testDate,
    sprouted,
    total,
    germinationPct,
    status: obj.status as BatchStatus,
    isSample: Boolean(obj.isSample),
  };
}

export function createBatchesRouter() {
  const store: TestedBatch[] = [...DEMO_BATCHES];
  const checkRateLimit = createRateLimiter(30, 60_000);

  function listBatches(req: Request, res: Response): void {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const crop = typeof req.query.crop === 'string' ? req.query.crop.trim() : '';

    const filtered = store.filter((b) => {
      if (crop && crop !== 'All' && b.crop !== crop) return false;
      if (!q) return true;
      const hay = `${b.lotNumber} ${b.brand} ${b.crop} ${b.status}`.toLowerCase();
      return hay.includes(q);
    });

    res.json({ batches: filtered });
  }

  function addBatch(req: Request, res: Response): void {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({ error: 'Too many batch posts. Wait a minute and try again.' });
      return;
    }
    try {
      const input = validateBatchInput(req.body);
      const entry: TestedBatch = {
        ...input,
        id: `batch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      store.unshift(entry);
      if (store.length > 100) {
        store.length = 100;
      }
      res.status(201).json({ batch: entry });
    } catch (err) {
      if (err instanceof HttpError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: 'Could not save tested batch.' });
    }
  }

  return { listBatches, addBatch };
}
