import { buildCorsHeaders } from './config.ts';

export interface NetlifyFunctionEvent {
  httpMethod?: string;
  path?: string;
  rawUrl?: string;
  headers?: Record<string, string | undefined> | null;
  queryStringParameters?: Record<string, string | undefined> | null;
  body?: string | null;
  isBase64Encoded?: boolean;
}

export interface NetlifyFunctionResponse {
  statusCode: number;
  headers: Record<string, string>;
  body: string;
  isBase64Encoded?: boolean;
}

export function getHeader(event: NetlifyFunctionEvent, name: string): string | undefined {
  const headers = event.headers;
  if (!headers) return undefined;
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target && typeof v === 'string') {
      return v;
    }
  }
  return undefined;
}

export function getClientIp(event: NetlifyFunctionEvent): string {
  const nfIp = getHeader(event, 'x-nf-client-connection-ip');
  if (nfIp) return nfIp.trim();
  const forwarded = getHeader(event, 'x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return 'unknown';
}

export function getCorsHeadersForEvent(
  event: NetlifyFunctionEvent,
  allowedMethods: string,
): Record<string, string> {
  return buildCorsHeaders(getHeader(event, 'origin'), allowedMethods);
}

export function optionsResponse(
  event: NetlifyFunctionEvent,
  allowedMethods: string,
): NetlifyFunctionResponse {
  return {
    statusCode: 204,
    headers: {
      Allow: allowedMethods,
      ...getCorsHeadersForEvent(event, allowedMethods),
    },
    body: '',
  };
}

export function jsonResponse(
  event: NetlifyFunctionEvent,
  statusCode: number,
  body: unknown,
  options?: {
    allowedMethods?: string;
    extraHeaders?: Record<string, string>;
    headOnly?: boolean;
  },
): NetlifyFunctionResponse {
  const allowedMethods = options?.allowedMethods ?? 'GET,POST,OPTIONS';
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...getCorsHeadersForEvent(event, allowedMethods),
      ...(options?.extraHeaders ?? {}),
    },
    body: options?.headOnly ? '' : JSON.stringify(body),
  };
}

export function parseJsonBody(
  event: NetlifyFunctionEvent,
  maxBytes = 32 * 1024,
): { ok: true; data: unknown } | { ok: false; error: string } {
  if (!event.body) {
    return { ok: true, data: {} };
  }
  const raw = event.isBase64Encoded
    ? Buffer.from(event.body, 'base64').toString('utf-8')
    : event.body;
  if (Buffer.byteLength(raw, 'utf-8') > maxBytes) {
    return { ok: false, error: 'Payload muito grande.' };
  }
  try {
    return { ok: true, data: JSON.parse(raw) };
  } catch {
    return { ok: false, error: 'Formato JSON inválido.' };
  }
}

export function getQueryParam(event: NetlifyFunctionEvent, key: string): string | undefined {
  const direct = event.queryStringParameters?.[key];
  if (typeof direct === 'string') return direct;
  if (typeof event.rawUrl === 'string') {
    try {
      const parsed = new URL(event.rawUrl);
      const val = parsed.searchParams.get(key);
      return val ?? undefined;
    } catch {
      return undefined;
    }
  }
  return undefined;
}
