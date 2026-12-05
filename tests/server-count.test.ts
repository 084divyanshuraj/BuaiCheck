import { describe, it, expect, vi } from 'vitest';
import {
  createRateLimiter,
  decodeAndValidateJpeg,
  validateCountOutput,
} from '../server/count';
import { createApp } from '../server/app';
import { countPoints } from '../src/lib/image';
import { NetworkRetryError, postPhotoCount } from '../src/lib/queue';

const TINY_JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
const TINY_JPEG_B64 = TINY_JPEG.toString('base64');

describe('server/count guards and validation', () => {
  it('accepts valid JPEG base64 with or without data URL prefix', () => {
    expect(decodeAndValidateJpeg(TINY_JPEG_B64).equals(TINY_JPEG)).toBe(true);
    expect(
      decodeAndValidateJpeg(`data:image/jpeg;base64,${TINY_JPEG_B64}`).equals(
        TINY_JPEG
      )
    ).toBe(true);
  });

  it('rejects PNG or non-JPEG payloads', () => {
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47]).toString('base64');
    expect(() => decodeAndValidateJpeg(pngHeader)).toThrow(/Only JPEG/);
    expect(() =>
      decodeAndValidateJpeg(`data:image/png;base64,${TINY_JPEG_B64}`)
    ).toThrow(/Only JPEG/);
  });

  it('rejects photos larger than 2 MB', () => {
    const big = Buffer.alloc(2 * 1024 * 1024 + 1, 0);
    big[0] = 0xff;
    big[1] = 0xd8;
    big[2] = 0xff;
    expect(() => decodeAndValidateJpeg(big.toString('base64'))).toThrow(/2 MB/);
  });

  it('validates and clamps AI output points, confidence, and note', () => {
    const out = validateCountOutput({
      isSeedPhoto: true,
      confidence: 1.5,
      note: '  Clear   cloth photo.  ',
      points: [
        { x: 0.25, y: 0.5, sprouted: true },
        { x: -0.2, y: 1.4, sprouted: false },
        { x: 'bad', y: 0.5, sprouted: true },
      ],
    });
    expect(out.isSeedPhoto).toBe(true);
    expect(out.confidence).toBe(1);
    expect(out.note).toBe('Clear cloth photo.');
    expect(out.points).toEqual([
      { x: 0.25, y: 0.5, sprouted: true },
      { x: 0, y: 1, sprouted: false },
    ]);

    const nonSeed = validateCountOutput({
      isSeedPhoto: false,
      confidence: 0.9,
      note: 'Not a seed photo.',
      points: [{ x: 0.5, y: 0.5, sprouted: true }],
    });
    expect(nonSeed).toEqual({
      isSeedPhoto: false,
      points: [],
      confidence: 0.9,
      note: 'Not a seed photo.',
    });
  });

  it('enforces per-IP rate limit', () => {
    const limit = createRateLimiter(2, 60_000);
    expect(limit('1.2.3.4', 1000)).toBe(true);
    expect(limit('1.2.3.4', 2000)).toBe(true);
    expect(limit('1.2.3.4', 3000)).toBe(false);
    expect(limit('1.2.3.4', 62_000)).toBe(true);
  });

  it('handles POST /api/count with mocked analyzer', async () => {
    const app = createApp({
      analyzer: async () => ({
        isSeedPhoto: true,
        points: [
          { x: 0.2, y: 0.3, sprouted: true },
          { x: 0.7, y: 0.6, sprouted: false },
        ],
        confidence: 0.92,
      }),
    });

    const server = app.listen(0);
    try {
      const addr = server.address();
      if (!addr || typeof addr === 'string') throw new Error('Bad address');
      const res = await fetch(`http://127.0.0.1:${addr.port}/api/count`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: TINY_JPEG_B64 }),
      });
      expect(res.status).toBe(200);
      const body = (await res.json()) as {
        isSeedPhoto: boolean;
        points: { x: number; y: number; sprouted: boolean }[];
      };
      expect(body.isSeedPhoto).toBe(true);
      expect(body.points.length).toBe(2);
      expect(countPoints(body.points)).toEqual({
        sprouted: 1,
        notSprouted: 1,
        total: 2,
        germinationPct: 50,
      });
    } finally {
      server.close();
    }
  });

  it('maps fetch network failure to NetworkRetryError for offline queue auto-retry', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));
    try {
      await expect(postPhotoCount(TINY_JPEG_B64)).rejects.toBeInstanceOf(
        NetworkRetryError
      );
    } finally {
      fetchSpy.mockRestore();
    }
  });
});
