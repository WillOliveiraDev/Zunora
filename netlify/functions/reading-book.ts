import { getBookChapterResponse } from '../../server/readingBooks.ts';
import {
  getQueryParam,
  jsonResponse,
  optionsResponse,
  type NetlifyFunctionEvent,
  type NetlifyFunctionResponse,
} from '../../server/netlifyAdapter.ts';

const ALLOWED_METHODS = 'GET,HEAD,OPTIONS';
const PATH_BOOK_ID_RE = /\/(?:api\/reading\/book|\.netlify\/functions\/reading-book)\/([^/?#]+)/;

function extractGutenbergId(event: NetlifyFunctionEvent): string {
  const fromQuery = getQueryParam(event, 'gutenbergId');
  if (fromQuery && fromQuery.trim().length > 0) {
    return fromQuery.trim();
  }

  if (typeof event.path === 'string') {
    const match = event.path.match(PATH_BOOK_ID_RE);
    if (match?.[1]) return match[1].trim();
  }

  if (typeof event.rawUrl === 'string') {
    try {
      const parsed = new URL(event.rawUrl);
      const match = parsed.pathname.match(PATH_BOOK_ID_RE);
      if (match?.[1]) return match[1].trim();
    } catch {
      // Ignore malformed rawUrl and fall through to empty ID -> 404 JSON
    }
  }

  return '';
}

export async function handler(event: NetlifyFunctionEvent): Promise<NetlifyFunctionResponse> {
  const method = (event.httpMethod || 'GET').toUpperCase();

  if (method === 'OPTIONS') {
    return optionsResponse(event, ALLOWED_METHODS);
  }

  if (method !== 'GET' && method !== 'HEAD') {
    return jsonResponse(
      event,
      405,
      { ok: false, code: 'method_not_allowed', error: 'Método não permitido.' },
      { allowedMethods: ALLOWED_METHODS, extraHeaders: { Allow: ALLOWED_METHODS } },
    );
  }

  const rawId = extractGutenbergId(event);
  const rawChapter = getQueryParam(event, 'chapter');

  const result = await getBookChapterResponse(rawId, rawChapter, {
    timeoutMs: 4200,
    cacheControl: 'public, max-age=1800, s-maxage=86400',
  });

  return jsonResponse(event, result.status, result.body, {
    allowedMethods: ALLOWED_METHODS,
    extraHeaders: result.cacheControl ? { 'Cache-Control': result.cacheControl } : undefined,
    headOnly: method === 'HEAD',
  });
}
