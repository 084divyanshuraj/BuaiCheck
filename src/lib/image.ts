import type { SeedPoint } from './types';

const MAX_EDGE = 1280;
const MAX_TARGET_BYTES = 1_800_000;
const QUALITY_STEPS = [0.82, 0.7, 0.55, 0.4];

export interface CompressedPhoto {
  dataUrl: string;
  base64: string;
  bytes: number;
}

function loadBitmapOrImage(
  file: File
): Promise<{ width: number; height: number; draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; cleanup: () => void }> {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file).then((bmp) => ({
      width: bmp.width,
      height: bmp.height,
      draw: (ctx, w, h) => ctx.drawImage(bmp, 0, 0, w, h),
      cleanup: () => bmp.close(),
    }));
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
        cleanup: () => URL.revokeObjectURL(url),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read this image file.'));
    };
    img.src = url;
  });
}

function estimateBase64Bytes(base64: string): number {
  const padding = base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0;
  return Math.floor((base64.length * 3) / 4) - padding;
}

export async function compressPhotoToJpeg(file: File): Promise<CompressedPhoto> {
  const source = await loadBitmapOrImage(file);
  try {
    const scale = Math.min(1, MAX_EDGE / Math.max(source.width, source.height));
    const targetW = Math.max(1, Math.round(source.width * scale));
    const targetH = Math.max(1, Math.round(source.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not prepare photo canvas.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    source.draw(ctx, targetW, targetH);

    for (const quality of QUALITY_STEPS) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      const commaIdx = dataUrl.indexOf(',');
      const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
      const bytes = estimateBase64Bytes(base64);
      if (bytes <= MAX_TARGET_BYTES || quality === QUALITY_STEPS[QUALITY_STEPS.length - 1]) {
        if (bytes > 2 * 1024 * 1024) {
          throw new Error('Photo is still over 2 MB after compression. Try a closer shot.');
        }
        return { dataUrl, base64, bytes };
      }
    }

    throw new Error('Could not compress photo.');
  } finally {
    source.cleanup();
  }
}

export function countPoints(points: SeedPoint[]): {
  sprouted: number;
  notSprouted: number;
  total: number;
  germinationPct: number;
} {
  const total = points.length;
  const sprouted = points.filter((p) => p.sprouted).length;
  const notSprouted = total - sprouted;
  const germinationPct = total > 0 ? Math.round((sprouted / total) * 1000) / 10 : 0;
  return { sprouted, notSprouted, total, germinationPct };
}
