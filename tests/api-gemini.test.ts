import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const generateContentMock = vi.fn();

vi.mock('@google/genai', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@google/genai')>();
  class MockGoogleGenAI {
    models = {
      generateContent: generateContentMock,
    };
  }
  return {
    ...actual,
    GoogleGenAI: MockGoogleGenAI,
  };
});

import { createApp } from '../server/app';

const TINY_JPEG_B64 = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46,
]).toString('base64');

async function withServer(
  fn: (baseUrl: string) => Promise<void>
): Promise<void> {
  const app = createApp();
  const server = app.listen(0);
  try {
    const addr = server.address();
    if (!addr || typeof addr === 'string') {
      throw new Error('Failed to bind test server');
    }
    await fn(`http://127.0.0.1:${addr.port}`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
}

describe('API endpoints with mocked @google/genai', () => {
  const originalKey = process.env.GEMINI_API_KEY;
  const originalModel = process.env.GEMINI_MODEL;

  beforeEach(() => {
    generateContentMock.mockReset();
    process.env.GEMINI_API_KEY = 'test-fake-key';
    process.env.GEMINI_MODEL = 'gemini-3.5-flash-lite';
  });

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
    if (originalModel === undefined) {
      delete process.env.GEMINI_MODEL;
    } else {
      process.env.GEMINI_MODEL = originalModel;
    }
  });

  it('GET /api/health returns status without exposing API key', async () => {
    await withServer(async (base) => {
      const res = await fetch(`${base}/api/health`);
      expect(res.status).toBe(200);
      expect(res.headers.get('cache-control')).toBe('no-store');
      expect(res.headers.get('x-content-type-options')).toBe('nosniff');
      expect(res.headers.get('x-frame-options')).toBe('SAMEORIGIN');
      const text = await res.text();
      expect(text).not.toContain('test-fake-key');
      const json = JSON.parse(text) as {
        ok: boolean;
        model: string;
        aiConfigured: boolean;
      };
      expect(json).toMatchObject({
        ok: true,
        service: 'buaicheck',
        model: 'gemini-3.5-flash-lite',
        aiConfigured: true,
      });
    });
  });

  it('POST /api/count returns 503 when GEMINI_API_KEY is missing', async () => {
    delete process.env.GEMINI_API_KEY;
    await withServer(async (base) => {
      const res = await fetch(`${base}/api/count`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: TINY_JPEG_B64 }),
      });
      expect(res.status).toBe(503);
      const body = (await res.json()) as { error: string };
      expect(body.error).toContain('not configured');
    });
  });

  it('POST /api/count calls mocked Gemini with JSON schema and returns points', async () => {
    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({
        isSeedPhoto: true,
        confidence: 0.88,
        note: 'Clear top-down photo.',
        points: [
          { x: 0.15, y: 0.25, sprouted: true },
          { x: 0.65, y: 0.55, sprouted: false },
          { x: 1.4, y: -0.2, sprouted: true },
        ],
      }),
    });

    await withServer(async (base) => {
      const res = await fetch(`${base}/api/count`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: TINY_JPEG_B64 }),
      });
      expect(res.status).toBe(200);
      const body = (await res.json()) as {
        isSeedPhoto: boolean;
        confidence: number;
        note?: string;
        points: { x: number; y: number; sprouted: boolean }[];
      };
      expect(body.isSeedPhoto).toBe(true);
      expect(body.confidence).toBe(0.88);
      expect(body.note).toBe('Clear top-down photo.');
      expect(body.points).toEqual([
        { x: 0.15, y: 0.25, sprouted: true },
        { x: 0.65, y: 0.55, sprouted: false },
        { x: 1, y: 0, sprouted: true },
      ]);

      expect(generateContentMock).toHaveBeenCalledTimes(1);
      const callArg = generateContentMock.mock.calls[0][0] as {
        model: string;
        config: {
          responseMimeType: string;
          responseSchema: unknown;
          mediaResolution: string;
        };
      };
      expect(callArg.model).toBe('gemini-3.5-flash-lite');
      expect(callArg.config.responseMimeType).toBe('application/json');
      expect(callArg.config.responseSchema).toBeTruthy();
      expect(callArg.config.mediaResolution).toBe('MEDIA_RESOLUTION_HIGH');
    });
  });

  it('POST /api/count clears points when Gemini says isSeedPhoto is false', async () => {
    generateContentMock.mockResolvedValueOnce({
      text: JSON.stringify({
        isSeedPhoto: false,
        confidence: 0.95,
        points: [{ x: 0.5, y: 0.5, sprouted: true }],
      }),
    });

    await withServer(async (base) => {
      const res = await fetch(`${base}/api/count`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: TINY_JPEG_B64 }),
      });
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({
        isSeedPhoto: false,
        points: [],
        confidence: 0.95,
      });
    });
  });

  it('POST /api/count returns 502 on malformed Gemini JSON and 504 on AbortError', async () => {
    generateContentMock.mockResolvedValueOnce({ text: '{bad json' });

    await withServer(async (base) => {
      const badRes = await fetch(`${base}/api/count`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: TINY_JPEG_B64 }),
      });
      expect(badRes.status).toBe(502);

      const abortErr = new Error('aborted');
      abortErr.name = 'AbortError';
      generateContentMock.mockRejectedValueOnce(abortErr);

      const timeoutRes = await fetch(`${base}/api/count`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: TINY_JPEG_B64 }),
      });
      expect(timeoutRes.status).toBe(504);
    });
  });

  it('POST /api/count validates bad input, non-JPEG, >2MB, and rate limits at 429', async () => {
    generateContentMock.mockResolvedValue({
      text: JSON.stringify({ isSeedPhoto: true, confidence: 0.9, points: [] }),
    });

    await withServer(async (base) => {
      const emptyRes = await fetch(`${base}/api/count`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      expect(emptyRes.status).toBe(400);

      const pngB64 = Buffer.from([0x89, 0x50, 0x4e, 0x47]).toString('base64');
      const pngRes = await fetch(`${base}/api/count`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: pngB64 }),
      });
      expect(pngRes.status).toBe(400);

      const over2Mb = Buffer.alloc(2 * 1024 * 1024 + 10, 0);
      over2Mb[0] = 0xff;
      over2Mb[1] = 0xd8;
      over2Mb[2] = 0xff;
      const bigRes = await fetch(`${base}/api/count`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: over2Mb.toString('base64') }),
      });
      expect(bigRes.status).toBe(413);

      // Exhaust 20 requests/min rate limit (3 already used in this server instance)
      let hit429 = false;
      for (let i = 0; i < 20; i++) {
        const r = await fetch(`${base}/api/count`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: TINY_JPEG_B64 }),
        });
        if (r.status === 429) {
          hit429 = true;
          break;
        }
      }
      expect(hit429).toBe(true);
    });
  });
});
