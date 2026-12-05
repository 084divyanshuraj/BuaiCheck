import { describe, it, expect } from 'vitest';
import { deleteLotCheck, listLotChecks, saveLotCheck } from '../src/lib/history';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

describe('local saved lot checks history', () => {
  it('saves, caps at 8, and deletes lot checks offline', () => {
    const store = createMemoryStorage();
    for (let i = 1; i <= 10; i++) {
      saveLotCheck(
        {
          crop: 'Wheat',
          previousCrop: 'Rice',
          rain: 'Normal',
          soil: 'Moist',
          brand: `Bag ${i}`,
          lotNumber: `LOT-${i}`,
          countDate: '2026-12-05',
          sprouted: 80,
          total: 100,
          germinationPct: 80,
          plannedKg: 40,
          adjustedKg: 42.5,
          status: 'Increase Seed Rate',
          tone: 'wheat',
        },
        store
      );
    }

    const list = listLotChecks(store);
    expect(list.length).toBe(8);
    expect(list[0].brand).toBe('Bag 10');

    const afterDelete = deleteLotCheck(list[0].id, store);
    expect(afterDelete.length).toBe(7);
    expect(afterDelete[0].brand).toBe('Bag 9');
  });
});
