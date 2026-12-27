import { verifyFirebaseIdToken } from './auth.ts';
import { getGeminiApiKey } from './config.ts';
import { type PortableJsonResponse } from './helperService.ts';
import { checkRateLimit } from './rateLimit.ts';
import { performWordTranslation } from './readingTranslator.ts';

const VALID_LANGS = ['pt', 'en', 'es'] as const;
type UiLang = (typeof VALID_LANGS)[number];

/**
 * Portable, hosting-agnostic handler for POST /api/reading/translate.
 * Reused identically by Express (local / Hostinger) and Netlify Functions.
 */
export async function handleReadingTranslateRequest(params: {
  authorizationHeader?: string;
  body: unknown;
  clientIp?: string;
}): Promise<PortableJsonResponse> {
  const hasAuthHeader =
    typeof params.authorizationHeader === 'string' &&
    params.authorizationHeader.trim().length > 0;
  let uid: string | null = null;

  if (hasAuthHeader) {
    try {
      uid = await verifyFirebaseIdToken(params.authorizationHeader);
    } catch {
      return {
        status: 503,
        body: {
          ok: false,
          code: 'auth_unavailable',
          error: 'Não foi possível validar sua sessão agora. Tente novamente.',
        },
      };
    }

    if (!uid) {
      return {
        status: 401,
        body: {
          ok: false,
          code: 'unauthorized',
          error: 'Sessão inválida ou expirada. Faça login novamente para traduzir palavras.',
        },
      };
    }
  }

  const rateKey = uid ? `tr:uid:${uid}` : `tr:guest:${params.clientIp || 'unknown'}`;
  const rate = uid
    ? checkRateLimit(rateKey)
    : checkRateLimit(rateKey, { perMinute: 12, perHour: 60 });
  if (!rate.allowed) {
    const headers: Record<string, string> = {};
    if (rate.retryAfterSec) {
      headers['Retry-After'] = String(rate.retryAfterSec);
    }
    return {
      status: 429,
      headers,
      body: {
        ok: false,
        code: 'rate_limited',
        error: 'Muitas traduções em sequência. Aguarde um momento e tente novamente.',
      },
    };
  }

  const raw =
    params.body && typeof params.body === 'object' && !Array.isArray(params.body)
      ? (params.body as Record<string, unknown>)
      : null;
  const word = typeof raw?.word === 'string' ? raw.word.trim().slice(0, 80) : '';
  const sentence = typeof raw?.sentence === 'string' ? raw.sentence.trim().slice(0, 700) : '';
  const bookTitle = typeof raw?.bookTitle === 'string' ? raw.bookTitle.trim().slice(0, 160) : '';
  const targetLanguage =
    typeof raw?.targetLanguage === 'string' ? raw.targetLanguage.trim().slice(0, 48) : '';
  const uiLanguage: UiLang =
    typeof raw?.uiLanguage === 'string' &&
    (VALID_LANGS as readonly string[]).includes(raw.uiLanguage)
      ? (raw.uiLanguage as UiLang)
      : 'en';

  if (!word) {
    return {
      status: 400,
      body: {
        ok: false,
        code: 'invalid_input',
        error: 'Please select a valid English word to translate.',
      },
    };
  }

  try {
    const apiKey = uid ? getGeminiApiKey() || undefined : undefined;
    const result = await performWordTranslation({
      word,
      sentence,
      bookTitle,
      targetLanguage,
      uiLanguage,
      apiKey,
    });
    return {
      status: 200,
      headers: { 'Cache-Control': 'no-store' },
      body: { ok: true, result },
    };
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'UNSUPPORTED_LANGUAGE') {
      return {
        status: 400,
        body: {
          ok: false,
          code: 'unsupported_language',
          error: 'The selected target language is not currently supported.',
        },
      };
    }
    return {
      status: 502,
      body: {
        ok: false,
        code: 'provider_error',
        error: 'Unable to translate this word right now. Please check your connection and try again.',
      },
    };
  }
}
