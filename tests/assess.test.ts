import { describe, it, expect } from 'vitest';
import { assess, CROP_STANDARDS } from '../src/lib/assess';

describe('assess() germination standards and boundaries', () => {
  it('uses exact crop standards: Wheat 85, Rice 80, Maize 90', () => {
    expect(CROP_STANDARDS).toEqual({
      Wheat: 85,
      Rice: 80,
      Maize: 90,
    });
  });

  it('returns Sow Normally at exact standard boundary for Rice (80%)', () => {
    const res = assess({
      crop: 'Rice',
      previousCrop: 'Wheat',
      rain: 'Normal',
      soil: 'Moist',
      sprouted: 80,
      total: 100,
      plannedKg: 30,
    });
    expect(res.status).toBe('Sow Normally');
    expect(res.germinationPct).toBe(80);
    expect(res.adjustedKg).toBe(30);
    expect(res.extraKg).toBe(0);
    expect(res.seedReady).toBe(true);
    expect(res.fieldReady).toBe(true);
  });

  it('returns Increase Seed Rate just below Rice standard (79%)', () => {
    const res = assess({
      crop: 'Rice',
      previousCrop: 'Wheat',
      rain: 'Normal',
      soil: 'Moist',
      sprouted: 79,
      total: 100,
      plannedKg: 40,
    });
    expect(res.status).toBe('Increase Seed Rate');
    expect(res.germinationPct).toBe(79);
    expect(res.adjustedKg).toBe(40.5);
    expect(res.extraKg).toBe(0.5);
  });

  it('returns Sow Normally at exact standard for Wheat (85%) and Increase Seed Rate at 84%', () => {
    const ok = assess({
      crop: 'Wheat',
      previousCrop: 'Rice',
      rain: 'Normal',
      soil: 'Moist',
      sprouted: 85,
      total: 100,
      plannedKg: 50,
    });
    expect(ok.status).toBe('Sow Normally');
    expect(ok.adjustedKg).toBe(50);

    const low = assess({
      crop: 'Wheat',
      previousCrop: 'Rice',
      rain: 'Normal',
      soil: 'Moist',
      sprouted: 84,
      total: 100,
      plannedKg: 50,
    });
    expect(low.status).toBe('Increase Seed Rate');
    expect(low.adjustedKg).toBe(50.6);
    expect(low.extraKg).toBe(0.6);
  });

  it('returns Sow Normally at exact standard for Maize (90%) and Increase Seed Rate at 89%', () => {
    const ok = assess({
      crop: 'Maize',
      previousCrop: 'Pulses / Other',
      rain: 'Normal',
      soil: 'Moist',
      sprouted: 90,
      total: 100,
      plannedKg: 20,
    });
    expect(ok.status).toBe('Sow Normally');

    const low = assess({
      crop: 'Maize',
      previousCrop: 'Pulses / Other',
      rain: 'Normal',
      soil: 'Moist',
      sprouted: 89,
      total: 100,
      plannedKg: 20,
    });
    expect(low.status).toBe('Increase Seed Rate');
    expect(low.adjustedKg).toBe(20.2);
    expect(low.extraKg).toBe(0.2);
  });

  it('treats exact 60% as Increase Seed Rate, not Do Not Sow', () => {
    const res = assess({
      crop: 'Rice',
      previousCrop: 'Wheat',
      rain: 'Normal',
      soil: 'Moist',
      sprouted: 60,
      total: 100,
      plannedKg: 30,
    });
    expect(res.status).toBe('Increase Seed Rate');
    expect(res.seedReady).toBe(true);
    expect(res.adjustedKg).toBe(40);
    expect(res.extraKg).toBe(10);
  });

  it('treats 59% (below 60) as Do Not Sow This Seed with no adjusted kg', () => {
    const res = assess({
      crop: 'Rice',
      previousCrop: 'Wheat',
      rain: 'Normal',
      soil: 'Moist',
      sprouted: 59,
      total: 100,
      plannedKg: 30,
    });
    expect(res.status).toBe('Do Not Sow This Seed');
    expect(res.seedReady).toBe(false);
    expect(res.adjustedKg).toBeNull();
    expect(res.extraKg).toBeNull();
  });

  it('handles non-100 seed totals accurately', () => {
    const res = assess({
      crop: 'Wheat',
      previousCrop: 'Rice',
      rain: 'Normal',
      soil: 'Moist',
      sprouted: 17,
      total: 20,
      plannedKg: 40,
    });
    expect(res.germinationPct).toBe(85);
    expect(res.status).toBe('Sow Normally');
  });
});

describe('assess() status priority and field/rain/residue rules', () => {
  it('prioritizes Do Not Sow This Seed over Hold and Fix Field when germination < 60 and soil Dry', () => {
    const res = assess({
      crop: 'Wheat',
      previousCrop: 'Rice',
      rain: 'Less',
      soil: 'Dry',
      sprouted: 50,
      total: 100,
      plannedKg: 40,
    });
    expect(res.status).toBe('Do Not Sow This Seed');
    expect(res.fieldReady).toBe(false);
    expect(res.adjustedKg).toBeNull();
    expect(res.reasons.some((r) => r.toLowerCase().includes('dry'))).toBe(true);
    expect(res.actions.some((a) => a.toLowerCase().includes('irrigation'))).toBe(true);
  });

  it('prioritizes Hold and Fix Field over Increase Seed Rate when 60 <= germ < standard and soil Waterlogged', () => {
    const res = assess({
      crop: 'Rice',
      previousCrop: 'Wheat',
      rain: 'Too much',
      soil: 'Waterlogged',
      sprouted: 70,
      total: 100,
      plannedKg: 35,
    });
    expect(res.status).toBe('Hold and Fix Field');
    expect(res.fieldReady).toBe(false);
    expect(res.adjustedKg).toBe(40);
    expect(res.extraKg).toBe(5);
    expect(res.actions.some((a) => a.toLowerCase().includes('drainage'))).toBe(true);
  });

  it('adds drainage check when rain is Too much', () => {
    const res = assess({
      crop: 'Maize',
      previousCrop: 'Wheat',
      rain: 'Too much',
      soil: 'Moist',
      sprouted: 95,
      total: 100,
      plannedKg: 20,
    });
    expect(res.status).toBe('Sow Normally');
    expect(res.reasons.some((r) => r.toLowerCase().includes('too much'))).toBe(true);
    expect(res.actions.some((a) => a.toLowerCase().includes('drainage'))).toBe(true);
  });

  it('adds irrigation plan when rain is Less', () => {
    const res = assess({
      crop: 'Wheat',
      previousCrop: 'Rice',
      rain: 'Less',
      soil: 'Moist',
      sprouted: 90,
      total: 100,
      plannedKg: 40,
    });
    expect(res.status).toBe('Sow Normally');
    expect(res.reasons.some((r) => r.toLowerCase().includes('less'))).toBe(true);
    expect(res.actions.some((a) => a.toLowerCase().includes('irrigation'))).toBe(true);
  });

  it('adds residue pest and disease check when previousCrop matches crop', () => {
    const res = assess({
      crop: 'Rice',
      previousCrop: 'Rice',
      rain: 'Normal',
      soil: 'Moist',
      sprouted: 85,
      total: 100,
      plannedKg: 30,
    });
    expect(res.reasons.some((r) => r.toLowerCase().includes('rice'))).toBe(true);
    expect(res.actions.some((a) => a.toLowerCase().includes('residue'))).toBe(true);
  });

  it('validates invalid numeric inputs', () => {
    expect(() =>
      assess({
        crop: 'Rice',
        previousCrop: 'Wheat',
        rain: 'Normal',
        soil: 'Moist',
        sprouted: 10,
        total: 0,
        plannedKg: 30,
      })
    ).toThrow();
    expect(() =>
      assess({
        crop: 'Rice',
        previousCrop: 'Wheat',
        rain: 'Normal',
        soil: 'Moist',
        sprouted: 105,
        total: 100,
        plannedKg: 30,
      })
    ).toThrow();
    expect(() =>
      assess({
        crop: 'Rice',
        previousCrop: 'Wheat',
        rain: 'Normal',
        soil: 'Moist',
        sprouted: 80,
        total: 100,
        plannedKg: 0,
      })
    ).toThrow();
  });
});
