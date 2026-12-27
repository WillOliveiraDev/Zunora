import {
  getClientIp,
  getHeader,
  jsonResponse,
  optionsResponse,
  parseJsonBody,
  type NetlifyFunctionEvent,
  type NetlifyFunctionResponse,
} from '../../server/netlifyAdapter.ts';
import { handleReadingTranslateRequest } from '../../server/translateHandler.ts';

const ALLOWED_METHODS = 'POST,OPTIONS';

export async function handler(event: NetlifyFunctionEvent): Promise<NetlifyFunctionResponse> {
  const method = (event.httpMethod || 'POST').toUpperCase();

  if (method === 'OPTIONS') {
    return optionsResponse(event, ALLOWED_METHODS);
  }

  if (method !== 'POST') {
    return jsonResponse(
      event,
      405,
      { ok: false, code: 'method_not_allowed', error: 'Método não permitido.' },
      { allowedMethods: ALLOWED_METHODS, extraHeaders: { Allow: ALLOWED_METHODS } },
    );
  }

  const parsedBody = parseJsonBody(event, 32 * 1024);
  if (!parsedBody.ok) {
    return jsonResponse(
      event,
      400,
      { ok: false, code: 'invalid_json', error: parsedBody.error },
      { allowedMethods: ALLOWED_METHODS },
    );
  }

  const result = await handleReadingTranslateRequest({
    authorizationHeader: getHeader(event, 'authorization'),
    body: parsedBody.data,
    clientIp: getClientIp(event),
  });

  return jsonResponse(event, result.status, result.body, {
    allowedMethods: ALLOWED_METHODS,
    extraHeaders: result.headers,
  });
}
