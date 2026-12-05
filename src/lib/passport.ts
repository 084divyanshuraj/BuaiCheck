import qrcode from 'qrcode-generator';
import { CROP_LABELS, type AssessResult } from './assess';

export const PASSPORT_DISCLAIMER = "Farmer's own test, not a lab certificate";

export interface PassportPayload {
  crop: string;
  brand: string;
  lotNumber: string;
  testDate: string;
  sprouted: number;
  total: number;
  germinationPct: number;
  status: string;
  note: string;
}

export function buildPassportPayload(
  result: AssessResult,
  brand: string,
  lotNumber: string,
  testDate: string
): PassportPayload {
  return {
    crop: CROP_LABELS[result.crop],
    brand: brand.trim() || 'Unspecified',
    lotNumber: lotNumber.trim() || 'N/A',
    testDate: testDate || 'Not set',
    sprouted: result.sprouted,
    total: result.total,
    germinationPct: result.germinationPct,
    status: result.status,
    note: PASSPORT_DISCLAIMER,
  };
}

export function formatPassportQrText(payload: PassportPayload): string {
  return [
    'BuaiCheck Seed Passport',
    `Crop: ${payload.crop}`,
    `Brand: ${payload.brand}`,
    `Lot: ${payload.lotNumber}`,
    `Test date: ${payload.testDate}`,
    `Count: ${payload.sprouted}/${payload.total} (${payload.germinationPct}%)`,
    `Status: ${payload.status}`,
    payload.note,
  ].join('\n');
}

export interface QrMatrix {
  size: number;
  modules: boolean[][];
}

export function generateQrMatrix(text: string): QrMatrix {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const size = qr.getModuleCount();
  const modules: boolean[][] = [];
  for (let r = 0; r < size; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < size; c++) {
      row.push(qr.isDark(r, c));
    }
    modules.push(row);
  }
  return { size, modules };
}

export function buildShareText(result: AssessResult): string {
  const seedLine =
    result.adjustedKg === null
      ? `Seed rate: Do not sow this seed (${result.germinationPct}% < 60%)`
      : `Seed rate: ${result.plannedKg} kg planned -> ${result.adjustedKg} kg adjusted (+${result.extraKg} kg extra)`;

  return [
    `BuaiCheck Sowing Card (${CROP_LABELS[result.crop]})`,
    `Status: ${result.status}`,
    `Germination: ${result.sprouted}/${result.total} (${result.germinationPct}%, standard ${result.standardPct}%)`,
    seedLine,
    'What to do now:',
    ...result.actions.map((a) => `- ${a}`),
    'Note: Farmer test & field report, not a lab certificate.',
  ].join('\n');
}

export function buildSmsHref(text: string): string {
  return `sms:?body=${encodeURIComponent(text)}`;
}
