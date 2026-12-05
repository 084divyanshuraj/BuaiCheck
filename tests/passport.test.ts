import { describe, it, expect } from 'vitest';
import { assess } from '../src/lib/assess';
import {
  buildPassportPayload,
  buildShareText,
  buildSmsHref,
  formatPassportQrText,
  generateQrMatrix,
  PASSPORT_DISCLAIMER,
} from '../src/lib/passport';

describe('passport & share helpers', () => {
  const sampleResult = assess({
    crop: 'Wheat',
    previousCrop: 'Wheat',
    rain: 'Less',
    soil: 'Moist',
    sprouted: 74,
    total: 100,
    plannedKg: 40,
  });

  it('includes all required Seed Passport fields and exact disclaimer', () => {
    const payload = buildPassportPayload(
      sampleResult,
      'Sabour Sample',
      'LOT-12',
      '2026-12-05'
    );
    expect(payload.crop).toBe('Wheat');
    expect(payload.brand).toBe('Sabour Sample');
    expect(payload.lotNumber).toBe('LOT-12');
    expect(payload.testDate).toBe('2026-12-05');
    expect(payload.sprouted).toBe(74);
    expect(payload.total).toBe(100);
    expect(payload.status).toBe('Increase Seed Rate');
    expect(payload.note).toBe("Farmer's own test, not a lab certificate");

    const text = formatPassportQrText(payload);
    expect(text).toContain('Wheat');
    expect(text).toContain('Sabour Sample');
    expect(text).toContain('LOT-12');
    expect(text).toContain('2026-12-05');
    expect(text).toContain('74/100');
    expect(text).toContain('Increase Seed Rate');
    expect(text).toContain(PASSPORT_DISCLAIMER);
  });

  it('generates a valid offline QR matrix', () => {
    const payload = buildPassportPayload(sampleResult, '', '', '2026-12-05');
    const matrix = generateQrMatrix(formatPassportQrText(payload));
    expect(matrix.size).toBeGreaterThan(20);
    expect(matrix.modules.length).toBe(matrix.size);
    expect(matrix.modules[0].length).toBe(matrix.size);
  });

  it('builds SMS and share text with adjusted kg or do-not-sow notice', () => {
    const shareText = buildShareText(sampleResult);
    expect(shareText).toContain('Increase Seed Rate');
    expect(shareText).toContain('45.9 kg');
    expect(buildSmsHref(shareText)).toMatch(/^sms:\?body=/);

    const badResult = assess({
      crop: 'Rice',
      previousCrop: 'Wheat',
      rain: 'Normal',
      soil: 'Moist',
      sprouted: 50,
      total: 100,
      plannedKg: 35,
    });
    const badText = buildShareText(badResult);
    expect(badText).toContain('Do Not Sow This Seed');
    expect(badText).not.toContain('adjusted');
  });
});
