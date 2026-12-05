import type { StatusTone } from './assess';
import {
  formatPassportQrText,
  generateQrMatrix,
  PASSPORT_DISCLAIMER,
  type PassportPayload,
} from './passport';

const TONE_COLORS: Record<StatusTone, { bg: string; fg: string }> = {
  green: { bg: '#1F5C3A', fg: '#FFFFFF' },
  wheat: { bg: '#E8B53A', fg: '#17261C' },
  soil: { bg: '#7A4B27', fg: '#FFFFFF' },
  danger: { bg: '#A8321F', fg: '#FFFFFF' },
};

export function renderPassportCardBlob(
  payload: PassportPayload,
  tone: StatusTone
): Promise<Blob> {
  const width = 720;
  const height = 940;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return Promise.reject(new Error('Canvas is not available in this browser.'));
  }

  // Printed field-guide background
  ctx.fillStyle = '#F7F1E3';
  ctx.fillRect(0, 0, width, height);

  // Outer card frame
  ctx.fillStyle = '#FFFDF8';
  ctx.fillRect(28, 28, width - 56, height - 56);
  ctx.strokeStyle = '#17261C';
  ctx.lineWidth = 4;
  ctx.strokeRect(28, 28, width - 56, height - 56);

  // Top header band
  ctx.fillStyle = '#1F5C3A';
  ctx.fillRect(28, 28, width - 56, 84);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 30px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
  ctx.fillText('BuaiCheck — Seed Lot Passport', 56, 80);

  // Status stamp
  const badge = TONE_COLORS[tone];
  ctx.fillStyle = badge.bg;
  ctx.fillRect(56, 134, width - 112, 56);
  ctx.strokeStyle = '#17261C';
  ctx.lineWidth = 3;
  ctx.strokeRect(56, 134, width - 112, 56);
  ctx.fillStyle = badge.fg;
  ctx.font = 'bold 26px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(payload.status.toUpperCase(), width / 2, 171);
  ctx.textAlign = 'left';

  // Offline QR code drawn crisply from matrix
  const matrix = generateQrMatrix(formatPassportQrText(payload));
  const qrBoxSize = 276;
  const qrX = (width - qrBoxSize) / 2;
  const qrY = 212;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(qrX, qrY, qrBoxSize, qrBoxSize);
  ctx.strokeStyle = '#17261C';
  ctx.lineWidth = 3;
  ctx.strokeRect(qrX, qrY, qrBoxSize, qrBoxSize);

  const quiet = 2;
  const cell = qrBoxSize / (matrix.size + quiet * 2);
  ctx.fillStyle = '#17261C';
  for (let r = 0; r < matrix.size; r++) {
    for (let c = 0; c < matrix.size; c++) {
      if (matrix.modules[r][c]) {
        ctx.fillRect(
          Math.floor(qrX + (c + quiet) * cell),
          Math.floor(qrY + (r + quiet) * cell),
          Math.ceil(cell),
          Math.ceil(cell)
        );
      }
    }
  }

  // Details ledger
  const rows: [string, string][] = [
    ['Crop', payload.crop],
    ['Brand', payload.brand],
    ['Lot Number', payload.lotNumber],
    ['Test Date', payload.testDate],
    ['Sprouted / Total', `${payload.sprouted} / ${payload.total} (${payload.germinationPct}%)`],
  ];

  let y = 534;
  for (const [label, val] of rows) {
    ctx.fillStyle = '#46574B';
    ctx.font = 'bold 22px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
    ctx.fillText(label, 56, y);

    ctx.fillStyle = '#17261C';
    ctx.font = 'bold 22px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(val.slice(0, 32), width - 56, y);
    ctx.textAlign = 'left';

    ctx.strokeStyle = '#CBBFA7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(56, y + 14);
    ctx.lineTo(width - 56, y + 14);
    ctx.stroke();
    y += 54;
  }

  // Disclaimer banner
  ctx.fillStyle = '#E8B53A';
  ctx.fillRect(56, 808, width - 112, 64);
  ctx.strokeStyle = '#17261C';
  ctx.lineWidth = 3;
  ctx.strokeRect(56, 808, width - 112, 64);
  ctx.fillStyle = '#17261C';
  ctx.font = 'bold 21px system-ui, -apple-system, Segoe UI, Roboto, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(PASSPORT_DISCLAIMER, width / 2, 847);

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Could not export Passport PNG.'));
        return;
      }
      resolve(blob);
    }, 'image/png');
  });
}
