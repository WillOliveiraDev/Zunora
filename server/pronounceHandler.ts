import { checkSimplePerMinuteLimit } from './rateLimit.ts';
import { fetchAmericanEnglishPronunciationAudio } from './readingTranslator.ts';

export type PortablePronounceResponse =
  | {
      status: 200;
      headers: Record<string, string>;
      isAudio: true;
      buffer: Buffer;
    }
  | {
      status: number;
      headers?: Record<string, string>;
      isAudio: false;
      body: { ok: false; error: string };
    };

/**
 * Portable, hosting-agnostic handler for GET /api/reading/pronounce.
 * Always returns genuine American English (en-US) audio bytes, independent of translation language.
 * Reused identically by Express (local / Hostinger) and Netlify Functions.
 */
export async function handlePronounceRequest(params: {
  word: unknown;
  clientIp?: string;
}): Promise<PortablePronounceResponse> {
  const ip = params.clientIp || 'unknown';
  if (!checkSimplePerMinuteLimit(`pronounce:${ip}`, 60)) {
    return {
      status: 429,
      isAudio: false,
      body: {
        ok: false,
        error: 'Too many pronunciation requests. Please wait a moment.',
      },
    };
  }

  const rawWord = typeof params.word === 'string' ? params.word : '';
  const word = rawWord.trim().slice(0, 64);
  if (!word) {
    return {
      status: 400,
      isAudio: false,
      body: { ok: false, error: 'Missing word parameter.' },
    };
  }

  try {
    const audio = await fetchAmericanEnglishPronunciationAudio(word);
    return {
      status: 200,
      isAudio: true,
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(audio.buffer.byteLength),
        'Cache-Control': 'public, max-age=86400, s-maxage=604800',
        'X-Pronunciation-Source': audio.source,
      },
      buffer: audio.buffer,
    };
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'INVALID_WORD') {
      return {
        status: 400,
        isAudio: false,
        body: { ok: false, error: 'Invalid English word.' },
      };
    }
    return {
      status: 502,
      isAudio: false,
      body: { ok: false, error: 'Pronunciation audio is temporarily unavailable.' },
    };
  }
}
