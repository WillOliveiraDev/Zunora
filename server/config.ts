import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function getModuleDir(): string {
  try {
    if (
      typeof import.meta !== 'undefined' &&
      typeof import.meta.url === 'string' &&
      import.meta.url
    ) {
      return path.dirname(fileURLToPath(import.meta.url));
    }
  } catch {
    // Fallback below when bundled as CommonJS where import.meta.url is unavailable
  }
  if (typeof __dirname === 'string' && __dirname) {
    return __dirname;
  }
  return process.cwd();
}

let cachedProjectId: string | null = null;

function normalizeOrigin(raw: string): string {
  return raw.trim().replace(/\/+$/, '');
}

/**
 * Resolves the Firebase Project ID (public identifier, non-secret).
 * Priority:
 *   1. `process.env.FIREBASE_PROJECT_ID`
 *   2. `firebase-applet-config.json` (checked safely across cwd and module parent paths)
 */
export function getFirebaseProjectId(): string {
  const fromEnv = process.env.FIREBASE_PROJECT_ID?.trim();
  if (fromEnv) return fromEnv;

  if (cachedProjectId !== null) return cachedProjectId;

  const moduleDir = getModuleDir();
  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(moduleDir, '..', 'firebase-applet-config.json'),
    path.resolve(moduleDir, '..', '..', 'firebase-applet-config.json'),
  ];

  for (const cfgPath of candidates) {
    try {
      if (!fs.existsSync(cfgPath)) continue;
      const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { projectId?: unknown };
      if (typeof cfg.projectId === 'string' && cfg.projectId.trim()) {
        cachedProjectId = cfg.projectId.trim();
        return cachedProjectId;
      }
    } catch {
      // Try next candidate path
    }
  }

  cachedProjectId = '';
  return '';
}

export function getGeminiApiKey(): string {
  return process.env.GEMINI_API_KEY?.trim() || '';
}

/**
 * Parses comma-separated `CORS_ORIGIN` env var into a normalized allowlist Set.
 * Never allows wildcard `*` on authenticated endpoints.
 */
export function getAllowedOrigins(): Set<string> {
  const raw = process.env.CORS_ORIGIN || '';
  const origins = new Set<string>();
  for (const part of raw.split(',')) {
    const clean = normalizeOrigin(part);
    if (!clean || clean === '*') continue;
    try {
      const parsed = new URL(clean);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        origins.add(parsed.origin);
      }
    } catch {
      // Skip malformed origin entries
    }
  }
  return origins;
}

/**
 * Builds strict CORS response headers when the request `Origin` matches the allowlist.
 * Same-origin requests (no `Origin` header) receive no wildcard header.
 */
export function buildCorsHeaders(
  originHeader: string | undefined,
  allowedMethods = 'GET,POST,OPTIONS',
): Record<string, string> {
  if (!originHeader) return {};
  const allowedOrigins = getAllowedOrigins();
  if (allowedOrigins.size === 0) return {};

  let normalized = '';
  try {
    normalized = new URL(originHeader).origin;
  } catch {
    return {};
  }

  if (!allowedOrigins.has(normalized)) {
    return {};
  }

  return {
    'Access-Control-Allow-Origin': normalized,
    Vary: 'Origin',
    'Access-Control-Allow-Methods': allowedMethods,
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  };
}

export function getHealthResponse(): {
  status: number;
  headers: Record<string, string>;
  body: { ok: true; helperConfigured: boolean; authConfigured: boolean };
} {
  return {
    status: 200,
    headers: { 'Cache-Control': 'no-store' },
    body: {
      ok: true,
      helperConfigured: Boolean(getGeminiApiKey()),
      authConfigured: Boolean(getFirebaseProjectId()),
    },
  };
}

export function shouldServeFrontend(projectRoot: string): boolean {
  const flag = process.env.SERVE_FRONTEND?.trim().toLowerCase();
  if (flag === 'false' || flag === '0' || flag === 'no') return false;
  if (flag === 'true' || flag === '1' || flag === 'yes') return true;
  return fs.existsSync(path.resolve(projectRoot, 'dist', 'index.html'));
}
