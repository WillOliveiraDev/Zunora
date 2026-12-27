import {
  getClientIp,
  getCorsHeadersForEvent,
  getQueryParam,
  jsonResponse,
  optionsResponse,
  type NetlifyFunctionEvent,
  type NetlifyFunctionResponse,
} from '../../server/netlifyAdapter.ts';
import { handlePronounceRequest } from '../../server/pronounceHandler.ts';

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
      { ok: false, error: 'Method not allowed.' },
      { allowedMethods: ALLOWED_METHODS, extraHeaders: { Allow: ALLOWED_METHODS } },
    );
  }

  const word = getQueryParam(event, 'word') ?? '';
  const result = await handlePronounceRequest({
    word,
    clientIp: getClientIp(event),
  });

  if (!result.isAudio) {
    return jsonResponse(event, result.status, result.body, {
      allowedMethods: ALLOWED_METHODS,
      extraHeaders: result.headers,
      headOnly: method === 'HEAD',
    });
  }

  return {
    statusCode: 200,
    headers: {
      ...getCorsHeadersForEvent(event, ALLOWED_METHODS),
      ...result.headers,
    },
    isBase64Encoded: true,
    body: method === 'HEAD' ? '' : result.buffer.toString('base64'),
  };
}
