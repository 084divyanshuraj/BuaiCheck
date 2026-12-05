import { describe, it, expect } from 'vitest';
import { createApp } from '../server/app';
import { validateBatchInput } from '../server/batches';
import {
  filterBatches,
  mergeBatches,
  OFFLINE_DEMO_BATCHES,
} from '../src/lib/batches';

describe('Tested Batches filtering, merging, and API', () => {
  it('filters batches by lot number, brand, crop, and status', () => {
    expect(filterBatches(OFFLINE_DEMO_BATCHES, 'SAMPLE-PAT-104', 'All').length).toBe(1);
    expect(filterBatches(OFFLINE_DEMO_BATCHES, 'sabour', 'All')[0].crop).toBe('Wheat');
    expect(filterBatches(OFFLINE_DEMO_BATCHES, '', 'Rice').length).toBe(1);
    expect(filterBatches(OFFLINE_DEMO_BATCHES, 'Do Not Sow', 'Wheat').length).toBe(1);
  });

  it('merges local saved lot checks without duplicating identical lot numbers', () => {
    const merged = mergeBatches(OFFLINE_DEMO_BATCHES, [
      {
        id: 'local-1',
        savedAt: '2026-12-05T10:00:00.000Z',
        crop: 'Wheat',
        previousCrop: 'Rice',
        rain: 'Normal',
        soil: 'Moist',
        brand: 'Local Bag',
        lotNumber: 'LOT-BIH-999',
        countDate: '2026-12-05',
        sprouted: 88,
        total: 100,
        germinationPct: 88,
        plannedKg: 40,
        adjustedKg: 40,
        status: 'Sow Normally',
        tone: 'green',
      },
    ]);
    expect(merged.length).toBe(OFFLINE_DEMO_BATCHES.length + 1);
    expect(merged[0].lotNumber).toBe('LOT-BIH-999');
  });

  it('validates POST /api/batches payloads cleanly', () => {
    expect(() =>
      validateBatchInput({
        crop: 'Wheat',
        brand: 'Sabour',
        lotNumber: '',
        sprouted: 80,
        total: 100,
        status: 'Increase Seed Rate',
      })
    ).toThrow(/lot/i);

    const valid = validateBatchInput({
      crop: 'Rice',
      brand: 'Swarna',
      lotNumber: 'LOT-777',
      testDate: '2026-12-05',
      sprouted: 82,
      total: 100,
      status: 'Sow Normally',
      isSample: false,
    });
    expect(valid.germinationPct).toBe(82);
  });

  it('supports GET /api/batches search and POST /api/batches creation', async () => {
    const app = createApp();
    const server = app.listen(0);
    try {
      const addr = server.address();
      if (!addr || typeof addr === 'string') throw new Error('Bad address');
      const base = `http://127.0.0.1:${addr.port}`;

      const postRes = await fetch(`${base}/api/batches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          crop: 'Maize',
          brand: 'Patna Hybrid',
          lotNumber: 'LOT-PAT-505',
          testDate: '2026-12-05',
          sprouted: 91,
          total: 100,
          status: 'Sow Normally',
          isSample: false,
        }),
      });
      expect(postRes.status).toBe(201);

      const searchRes = await fetch(`${base}/api/batches?q=LOT-PAT-505`);
      expect(searchRes.status).toBe(200);
      const body = (await searchRes.json()) as {
        batches: { lotNumber: string; germinationPct: number }[];
      };
      expect(body.batches.length).toBe(1);
      expect(body.batches[0].lotNumber).toBe('LOT-PAT-505');
      expect(body.batches[0].germinationPct).toBe(91);
    } finally {
      server.close();
    }
  });
});
