import { getHealthResponse } from '../../server/config.ts';
import {
  jsonResponse,
  optionsResponse,
  type NetlifyFunctionEvent,
  type NetlifyFunctionResponse,
} from '../../server/netlifyAdapter.ts';

const ALLOWED_METHODS = 'GET,HEAD,OPTIONS';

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

  const res = getHealthResponse();
  return jsonResponse(event, res.status, res.body, {
    allowedMethods: ALLOWED_METHODS,
    extraHeaders: res.headers,
    headOnly: method === 'HEAD',
  });
}
