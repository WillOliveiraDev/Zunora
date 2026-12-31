import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { Request, Response, NextFunction } from 'express';
import {
  buildCorsHeaders,
  getHealthResponse,
  shouldServeFrontend,
} from './server/config.ts';
import { handleHelperRequest } from './server/helperService.ts';
import { handlePronounceRequest } from './server/pronounceHandler.ts';
import { getBookChapterResponse } from './server/readingBooks.ts';
import { handleReadingTranslateRequest } from './server/translateHandler.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const IS_BUNDLED_SERVER = path.basename(__dirname) === 'dist-server';
const PROJECT_ROOT = IS_BUNDLED_SERVER ? path.resolve(__dirname, '..') : __dirname;

function parsePort(raw: string | undefined, fallback = 3000): number {
  if (raw === undefined || raw.trim() === '') return fallback;
  const parsed = Number(raw.trim());
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 65535) return fallback;
  return parsed;
}

const PORT = parsePort(process.env.PORT, 3000);
const HOST = process.env.HOST?.trim() || '0.0.0.0';
const IS_PROD = process.env.NODE_ENV === 'production' || IS_BUNDLED_SERVER;

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Baseline platform-agnostic security headers
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Strict multi-origin CORS (no wildcard '*' on authenticated routes)
app.use('/api', (req: Request, res: Response, next: NextFunction) => {
  const corsHeaders = buildCorsHeaders(req.headers.origin, 'GET,HEAD,POST,OPTIONS');
  for (const [header, value] of Object.entries(corsHeaders)) {
    res.setHeader(header, value);
  }
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'GET,HEAD,POST,OPTIONS');
    res.status(204).end();
    return;
  }
  next();
});

app.use(express.json({ limit: '32kb' }));

// ---------- Shared Portable API Routes ----------

app.get('/api/health', (_req: Request, res: Response) => {
  const result = getHealthResponse();
  for (const [k, v] of Object.entries(result.headers)) {
    res.setHeader(k, v);
  }
  res.status(result.status).json(result.body);
});

app.post('/api/helper', async (req: Request, res: Response) => {
  const result = await handleHelperRequest({
    authorizationHeader: req.headers.authorization,
    body: req.body,
  });
  if (result.headers) {
    for (const [k, v] of Object.entries(result.headers)) {
      res.setHeader(k, v);
    }
  }
  res.status(result.status).json(result.body);
});

app.get('/api/reading/book/:gutenbergId', async (req: Request, res: Response) => {
  const result = await getBookChapterResponse(req.params.gutenbergId, req.query.chapter);
  if (result.cacheControl) {
    res.setHeader('Cache-Control', result.cacheControl);
  }
  res.status(result.status).json(result.body);
});

app.post('/api/reading/translate', async (req: Request, res: Response) => {
  const result = await handleReadingTranslateRequest({
    authorizationHeader: req.headers.authorization,
    body: req.body,
    clientIp: req.ip,
  });
  if (result.headers) {
    for (const [k, v] of Object.entries(result.headers)) {
      res.setHeader(k, v);
    }
  }
  res.status(result.status).json(result.body);
});

app.get('/api/reading/pronounce', async (req: Request, res: Response) => {
  const result = await handlePronounceRequest({
    word: req.query.word,
    clientIp: req.ip,
  });
  if (result.headers) {
    for (const [k, v] of Object.entries(result.headers)) {
      res.setHeader(k, v);
    }
  }
  if (!result.isAudio) {
    res.status(result.status).json(result.body);
    return;
  }
  res.status(200).send(result.buffer);
});

// Handle malformed JSON bodies cleanly
app.use(
  (
    err: Error & { type?: string; status?: number },
    _req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    if (err?.type === 'entity.parse.failed' || err?.status === 400) {
      res.status(400).json({ ok: false, code: 'invalid_json', error: 'Formato JSON inválido.' });
      return;
    }
    next(err);
  },
);

// Explicit JSON 404 for unknown API routes (never fall through to SPA index.html)
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ ok: false, code: 'not_found', error: 'Endpoint não encontrado.' });
});

async function startServer() {
  const distCoversDir = path.resolve(PROJECT_ROOT, 'dist', 'covers');
  const publicCoversDir = path.resolve(PROJECT_ROOT, 'public', 'covers');
  const coversDir =
    IS_PROD && fs.existsSync(distCoversDir) ? distCoversDir : publicCoversDir;

  if (fs.existsSync(coversDir)) {
    app.use(
      '/covers',
      express.static(coversDir, {
        maxAge: '7d',
        fallthrough: false,
      }),
    );
  }

  if (IS_PROD) {
    if (shouldServeFrontend(PROJECT_ROOT)) {
      const distDir = path.resolve(PROJECT_ROOT, 'dist');
      const distAssetsDir = path.resolve(distDir, 'assets');
      const indexHtmlPath = path.resolve(distDir, 'index.html');

      if (!fs.existsSync(indexHtmlPath)) {
        console.warn(
          `Warning: SERVE_FRONTEND is enabled, but ${indexHtmlPath} was not found. Run "npm run build" before starting.`,
        );
        app.get(/.*/, (_req: Request, res: Response) => {
          res.status(503).json({
            ok: false,
            code: 'frontend_missing',
            error: 'Frontend build not found. Run "npm run build" and restart the server.',
          });
        });
      } else {
        if (fs.existsSync(distAssetsDir)) {
          app.use(
            '/assets',
            express.static(distAssetsDir, {
              maxAge: '1y',
              immutable: true,
            }),
          );
        }
        app.use(
          express.static(distDir, {
            index: false,
            setHeaders: (res, filePath) => {
              if (filePath.endsWith('.html')) {
                res.setHeader('Cache-Control', 'no-cache');
              }
            },
          }),
        );
        app.get(/.*/, (_req: Request, res: Response) => {
          res.setHeader('Cache-Control', 'no-cache');
          res.sendFile(indexHtmlPath);
        });
      }
    } else {
      app.get('/', (_req: Request, res: Response) => {
        res.json({ ok: true, service: 'Zunora API' });
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = app.listen(PORT, HOST, () => {
    const address = server.address();
    const boundPort = typeof address === 'object' && address ? address.port : PORT;
    console.log(
      `Zunora server listening on http://${HOST}:${boundPort} (${IS_PROD ? 'production' : 'development'})`,
    );
  });

  server.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use on ${HOST}.`);
    } else if (err.code === 'EACCES') {
      console.error(`Insufficient permissions to bind ${HOST}:${PORT}.`);
    } else {
      console.error('Failed to start Zunora server:', err.message);
    }
    process.exit(1);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down Zunora server...`);
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err: unknown) => {
  console.error(
    'Fatal error during Zunora server startup:',
    err instanceof Error ? err.message : String(err),
  );
  process.exit(1);
});
