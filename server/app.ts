import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createBatchesRouter } from './batches.js';
import { createCountHandler, DEFAULT_GEMINI_MODEL, type CountAnalyzer } from './count.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface AppOptions {
  analyzer?: CountAnalyzer;
}

export function createApp(options: AppOptions = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    next();
  });

  app.use('/api', (_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.use(express.json({ limit: '3mb' }));

  app.get('/api/health', (_req, res) => {
    const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
    res.json({
      ok: true,
      service: 'buaicheck',
      model,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
      features: [
        'offline-pwa',
        'gemini-vision-seed-count',
        'sowing-card',
        'offline-qr-passport',
      ],
    });
  });

  const batchesRouter = createBatchesRouter();
  app.get('/api/batches', batchesRouter.listBatches);
  app.post('/api/batches', batchesRouter.addBatch);
  app.post('/api/count', createCountHandler(options.analyzer));

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (
      err &&
      typeof err === 'object' &&
      'type' in err &&
      (err as { type?: string }).type === 'entity.too.large'
    ) {
      res.status(413).json({ error: 'Photo must be 2 MB or smaller.' });
      return;
    }
    next(err);
  });

  // Serve built Vite static files when dist/ exists (production / Cloud Run)
  const distDir = path.resolve(__dirname, '..', 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}
