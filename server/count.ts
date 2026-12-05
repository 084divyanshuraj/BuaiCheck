import { GoogleGenAI, MediaResolution, Type } from '@google/genai';
import type { Request, Response } from 'express';

const MAX_BYTES = 2 * 1024 * 1024;
const TIMEOUT_MS = 35_000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 20;
export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export interface SeedPoint {
  x: number;
  y: number;
  sprouted: boolean;
}

export interface CountResult {
  isSeedPhoto: boolean;
  points: SeedPoint[];
  confidence: number;
  note?: string;
}

const COUNT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    isSeedPhoto: {
      type: Type.BOOLEAN,
      description:
        'True only if the photo shows seeds (rice, wheat, maize, etc.) laid out for germination counting.',
    },
    note: {
      type: Type.STRING,
      description:
        'One short plain-English sentence about photo clarity, clustering, or why it is not a seed photo.',
    },
    points: {
      type: Type.ARRAY,
      description: 'List of each visible seed with normalized x,y (0 to 1) and sprouted status.',
      items: {
        type: Type.OBJECT,
        properties: {
          x: { type: Type.NUMBER, description: 'Horizontal position from 0 (left) to 1 (right).' },
          y: { type: Type.NUMBER, description: 'Vertical position from 0 (top) to 1 (bottom).' },
          sprouted: {
            type: Type.BOOLEAN,
            description: 'True if a sprout, root, or shoot is emerging from this seed.',
          },
        },
        required: ['x', 'y', 'sprouted'],
      },
    },
    confidence: {
      type: Type.NUMBER,
      description: 'Confidence score from 0 to 1.',
    },
  },
  required: ['isSeedPhoto', 'note', 'points', 'confidence'],
};

const COUNT_PROMPT = [
  'You are helping a farmer count sprouted seeds from a wet-cloth germination test.',
  'First decide if this image shows seeds on a cloth, paper, tray, or hand.',
  'If not, set isSeedPhoto to false, points to [], and write a short plain-English note explaining why.',
  'If yes, scan carefully across the whole image so every visible seed (even touching ones) is marked once at the center of its seed body (x 0..1 left-to-right, y 0..1 top-to-bottom).',
  'Inspect both ends of every seed closely for any emerging white, cream, or pale-green root tip or shoot (even small 2mm sprouts against light cloth): set sprouted to true if any sprout or root is emerging, and false only if the seed coat is intact with no emerging sprout.',
  'Also write a short 1-sentence plain-English photo quality note for the farmer.',
  'Return JSON only matching the schema.',
].join(' ');

export function decodeAndValidateJpeg(imageBase64: unknown): Buffer {
  if (typeof imageBase64 !== 'string' || imageBase64.trim().length === 0) {
    throw new HttpError(400, 'Please select a JPEG photo first.');
  }

  let raw = imageBase64.trim();
  if (raw.startsWith('data:')) {
    const match = /^data:([^;]+);base64,(.+)$/i.exec(raw);
    if (!match) {
      throw new HttpError(400, 'Invalid photo encoding.');
    }
    const mime = match[1].toLowerCase();
    if (mime !== 'image/jpeg' && mime !== 'image/jpg') {
      throw new HttpError(400, 'Only JPEG photos are allowed.');
    }
    raw = match[2];
  }

  if (!/^[A-Za-z0-9+/=\s]+$/.test(raw)) {
    throw new HttpError(400, 'Invalid base64 photo data.');
  }

  const buf = Buffer.from(raw, 'base64');
  if (buf.length === 0) {
    throw new HttpError(400, 'Photo data is empty.');
  }
  if (buf.length > MAX_BYTES) {
    throw new HttpError(413, 'Photo must be 2 MB or smaller.');
  }
  // JPEG magic bytes: FF D8 FF
  if (buf.length < 3 || buf[0] !== 0xff || buf[1] !== 0xd8 || buf[2] !== 0xff) {
    throw new HttpError(400, 'Only JPEG photos are allowed.');
  }

  return buf;
}

export function validateCountOutput(raw: unknown): CountResult {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid AI response structure');
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.isSeedPhoto !== 'boolean') {
    throw new Error('Missing isSeedPhoto boolean');
  }

  const rawConf = typeof obj.confidence === 'number' && Number.isFinite(obj.confidence)
    ? obj.confidence
    : 0.5;
  const confidence = Math.min(1, Math.max(0, Math.round(rawConf * 100) / 100));

  const cleanNote =
    typeof obj.note === 'string' && obj.note.trim().length > 0
      ? obj.note.replace(/\s+/g, ' ').trim().slice(0, 240)
      : undefined;

  if (!obj.isSeedPhoto) {
    return cleanNote
      ? { isSeedPhoto: false, points: [], confidence, note: cleanNote }
      : { isSeedPhoto: false, points: [], confidence };
  }

  if (!Array.isArray(obj.points)) {
    throw new Error('Missing points array');
  }

  const points: SeedPoint[] = [];
  for (const item of obj.points) {
    if (points.length >= 500) break;
    if (!item || typeof item !== 'object') continue;
    const p = item as Record<string, unknown>;
    if (
      typeof p.x === 'number' &&
      Number.isFinite(p.x) &&
      typeof p.y === 'number' &&
      Number.isFinite(p.y) &&
      typeof p.sprouted === 'boolean'
    ) {
      points.push({
        x: Math.min(1, Math.max(0, Math.round(p.x * 10000) / 10000)),
        y: Math.min(1, Math.max(0, Math.round(p.y * 10000) / 10000)),
        sprouted: p.sprouted,
      });
    }
  }

  return cleanNote
    ? { isSeedPhoto: true, points, confidence, note: cleanNote }
    : { isSeedPhoto: true, points, confidence };
}

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function createRateLimiter(
  maxRequests = RATE_LIMIT_MAX,
  windowMs = RATE_LIMIT_WINDOW_MS
) {
  const hits = new Map<string, number[]>();

  return function checkRateLimit(key: string, now = Date.now()): boolean {
    const timestamps = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (timestamps.length >= maxRequests) {
      hits.set(key, timestamps);
      return false;
    }
    timestamps.push(now);
    hits.set(key, timestamps);
    if (hits.size > 1000) {
      for (const [k, list] of hits.entries()) {
        if (list.every((t) => now - t >= windowMs)) {
          hits.delete(k);
        }
      }
    }
    return true;
  };
}

export type CountAnalyzer = (jpegBase64: string) => Promise<CountResult>;

async function callGeminiAnalyzer(jpegBase64: string): Promise<CountResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new HttpError(
      503,
      'AI photo counting is not configured on the server. Enter the count by hand.'
    );
  }

  const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  const ai = new GoogleGenAI({ apiKey });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [
        {
          role: 'user',
          parts: [
            { text: COUNT_PROMPT },
            {
              inlineData: {
                mimeType: 'image/jpeg',
                data: jpegBase64,
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: COUNT_SCHEMA,
        temperature: 0.1,
        mediaResolution: MediaResolution.MEDIA_RESOLUTION_HIGH,
        abortSignal: controller.signal,
      },
    });

    const text = response.text;
    if (!text) {
      throw new HttpError(502, 'AI returned an empty response. Please try again.');
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new HttpError(502, 'AI returned unreadable data. Please try again.');
    }

    return validateCountOutput(parsed);
  } catch (err) {
    if (err instanceof HttpError) throw err;
    if (controller.signal.aborted || (err as Error)?.name === 'AbortError') {
      throw new HttpError(
        504,
        'Photo check timed out. Please try again or enter the count by hand.'
      );
    }
    throw new HttpError(
      502,
      'Could not count seeds from the photo right now. Please try again or enter by hand.'
    );
  } finally {
    clearTimeout(timer);
  }
}

export function createCountHandler(analyzer: CountAnalyzer = callGeminiAnalyzer) {
  const checkRateLimit = createRateLimiter();

  return async function handleCount(req: Request, res: Response): Promise<void> {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        error: 'Too many photo checks. Please wait a minute and try again.',
      });
      return;
    }

    try {
      const buf = decodeAndValidateJpeg(req.body?.imageBase64);
      const cleanBase64 = buf.toString('base64');
      const result = await analyzer(cleanBase64);
      res.json(result);
    } catch (err) {
      if (err instanceof HttpError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      res.status(500).json({
        error: 'Unexpected error while checking photo. Try entering the count by hand.',
      });
    }
  };
}
