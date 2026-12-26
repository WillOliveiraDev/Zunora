import { getBookChapterResponse } from '../../server/readingBooks.ts';

interface NetlifyFunctionEvent {
  httpMethod?: string;
  path?: string;
  rawUrl?: string;
  queryStringParameters?: Record<string, string | undefined> | null;
}

interface NetlifyFunctionResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
}

const PATH_BOOK_ID_RE = /\/(?:api\/reading\/book|\.netlify\/functions\/reading-book)\/([^/?#]+)/;

function extractGutenbergId(event: NetlifyFunctionEvent): string {
  const fromQuery = event.queryStringParameters?.gutenbergId;
  if (typeof fromQuery === 'string' && fromQuery.trim().length > 0) {
    return fromQuery.trim();
  }

  if (typeof event.path === 'string') {
    const match = event.path.match(PATH_BOOK_ID_RE);
    if (match?.[1]) return match[1].trim();
  }

  if (typeof event.rawUrl === 'string') {
    try {
      const parsed = new URL(event.rawUrl);
      const queryVal = parsed.searchParams.get('gutenbergId');
      if (queryVal && queryVal.trim().length > 0) {
        return queryVal.trim();
      }
      const match = parsed.pathname.match(PATH_BOOK_ID_RE);
      if (match?.[1]) return match[1].trim();
    } catch {
      // Ignore malformed rawUrl and fall through to empty ID -> 404 JSON
    }
  }

  return '';
}

function extractChapterParam(event: NetlifyFunctionEvent): string | undefined {
  const fromQuery = event.queryStringParameters?.chapter;
  if (typeof fromQuery === 'string') {
    return fromQuery;
  }

  if (typeof event.rawUrl === 'string') {
    try {
      const parsed = new URL(event.rawUrl);
      const val = parsed.searchParams.get('chapter');
      return val ?? undefined;
    } catch {
      return undefined;
    }
  }

  return undefined;
}

function jsonHeaders(extra?: Record<string, string>): Record<string, string> {
  return {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extra,
  };
}

export async function handler(event: NetlifyFunctionEvent): Promise<NetlifyFunctionResponse> {
  const method = (event.httpMethod || 'GET').toUpperCase();

  if (method === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        Allow: 'GET, HEAD, OPTIONS',
      },
      body: '',
    };
  }

  if (method !== 'GET' && method !== 'HEAD') {
    return {
      statusCode: 405,
      headers: jsonHeaders({ Allow: 'GET, HEAD, OPTIONS' }),
      body: JSON.stringify({
        ok: false,
        code: 'method_not_allowed',
        error: 'Método não permitido.',
      }),
    };
  }

  const rawId = extractGutenbergId(event);
  const rawChapter = extractChapterParam(event);

  // Stay within Netlify's 10s synchronous function limit on standard plans
  const result = await getBookChapterResponse(rawId, rawChapter, {
    timeoutMs: 8000,
    cacheControl: 'public, max-age=1800, s-maxage=86400',
  });

  const headers = jsonHeaders(
    result.cacheControl ? { 'Cache-Control': result.cacheControl } : undefined,
  );

  return {
    statusCode: result.status,
    headers,
    body: method === 'HEAD' ? '' : JSON.stringify(result.body),
  };
}
