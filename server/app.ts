import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(express.json({ limit: '3mb' }));

  app.get('/api/health', (_req, res) => {
    const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
    res.json({
      ok: true,
      service: 'buaicheck',
      model,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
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
