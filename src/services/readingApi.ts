import { auth } from '../firebase/config.ts';
import {
  BookPayload,
  WordTranslationRequest,
  WordTranslationResult,
} from '../types/reading.ts';
import {
  speakStrictEnglishFallback,
  stopEnglishSpeech,
} from '../utils/englishVoice.ts';
import { normalizeLanguageCode } from '../utils/languages.ts';

// Client-side chapter cache to keep back/forward chapter navigation instantaneous
const chapterCache = new Map<string, BookPayload>();

// Client-side context- and language-aware TTL word translation cache (memory + sessionStorage)
interface TranslationCacheEntry {
  value: WordTranslationResult;
  expiresAt: number;
}

const TRANSLATION_STORAGE_KEY = 'zunora_word_tr_cache_v1';
const TRANSLATION_TTL_MS = 30 * 60 * 1000; // 30 minutes
const TRANSLATION_MAX_MEMORY = 400;
const TRANSLATION_MAX_STORAGE = 200;

const translationCache = new Map<string, TranslationCacheEntry>();
let translationStorageLoaded = false;

interface InFlightTranslation {
  promise: Promise<WordTranslationResult>;
  controller: AbortController;
  subscribers: number;
}

const inFlightTranslations = new Map<string, InFlightTranslation>();

function hashContext(sentence: string): string {
  const norm = sentence.toLowerCase().replace(/\s+/g, ' ').trim();
  if (!norm) return '0';
  let hash = 0x811c9dc5;
  for (let i = 0; i < norm.length; i++) {
    hash ^= norm.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

function buildTranslationCacheKey(payload: WordTranslationRequest): string {
  const wordKey = payload.word.trim().toLowerCase();
  const langKey = normalizeLanguageCode(payload.targetLanguage, payload.uiLanguage);
  return `${wordKey}|${langKey}|${hashContext(payload.sentence || '')}`;
}

function hydrateTranslationCache(): void {
  if (translationStorageLoaded) return;
  translationStorageLoaded = true;
  if (typeof window === 'undefined') return;
  try {
    const raw = window.sessionStorage.getItem(TRANSLATION_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, TranslationCacheEntry>;
    if (!parsed || typeof parsed !== 'object') return;
    const now = Date.now();
    for (const [k, entry] of Object.entries(parsed)) {
      if (entry && entry.value && typeof entry.expiresAt === 'number' && entry.expiresAt > now) {
        translationCache.set(k, entry);
      }
    }
  } catch {
    // Ignore corrupted or unavailable sessionStorage
  }
}

function persistTranslationCache(): void {
  if (typeof window === 'undefined') return;
  try {
    const now = Date.now();
    const out: Record<string, TranslationCacheEntry> = {};
    const entries = [...translationCache.entries()]
      .filter(([, v]) => v.expiresAt > now)
      .slice(-TRANSLATION_MAX_STORAGE);
    for (const [k, v] of entries) {
      out[k] = v;
    }
    window.sessionStorage.setItem(TRANSLATION_STORAGE_KEY, JSON.stringify(out));
  } catch {
    // Ignore quota errors
  }
}

export function getCachedWordTranslation(
  payload: WordTranslationRequest,
): WordTranslationResult | null {
  hydrateTranslationCache();
  const key = buildTranslationCacheKey(payload);
  const entry = translationCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    translationCache.delete(key);
    return null;
  }
  // LRU promotion
  translationCache.delete(key);
  translationCache.set(key, entry);
  return entry.value;
}

function setCachedWordTranslation(
  key: string,
  value: WordTranslationResult,
): void {
  hydrateTranslationCache();
  if (translationCache.has(key)) {
    translationCache.delete(key);
  } else if (translationCache.size >= TRANSLATION_MAX_MEMORY) {
    const now = Date.now();
    for (const [k, v] of translationCache) {
      if (now > v.expiresAt) translationCache.delete(k);
      if (translationCache.size < TRANSLATION_MAX_MEMORY) break;
    }
    if (translationCache.size >= TRANSLATION_MAX_MEMORY) {
      const oldest = translationCache.keys().next().value;
      if (oldest !== undefined) translationCache.delete(oldest);
    }
  }
  translationCache.set(key, { value, expiresAt: Date.now() + TRANSLATION_TTL_MS });
  persistTranslationCache();
}

function createAbortError(): Error {
  const err = new Error('ABORTED');
  err.name = 'AbortError';
  return err;
}

// Client-side bounded cache of fetched American English MP3 object URLs
const pronunciationBlobCache = new Map<string, string>();
let activeAudio: HTMLAudioElement | null = null;
let activePlaySeq = 0;

function cacheObjectUrl(key: string, blobUrl: string) {
  if (pronunciationBlobCache.size >= 120) {
    const oldestKey = pronunciationBlobCache.keys().next().value;
    if (oldestKey) {
      const oldUrl = pronunciationBlobCache.get(oldestKey);
      if (oldUrl) URL.revokeObjectURL(oldUrl);
      pronunciationBlobCache.delete(oldestKey);
    }
  }
  pronunciationBlobCache.set(key, blobUrl);
}

export function stopEnglishPronunciation(): void {
  activePlaySeq += 1;
  if (activeAudio) {
    try {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    } catch {
      // ignore
    }
    activeAudio = null;
  }
  stopEnglishSpeech();
}

export async function fetchBookChapter(
  gutenbergId: number,
  chapterIndex = 0,
): Promise<BookPayload> {
  const cacheKey = `${gutenbergId}:${chapterIndex}`;
  const cached = chapterCache.get(cacheKey);
  if (cached) return cached;

  const res = await fetch(`/api/reading/book/${gutenbergId}?chapter=${chapterIndex}`);
  const data = (await res.json().catch(() => null)) as
    | (BookPayload & { error?: string })
    | null;

  if (!res.ok || !data || !data.ok) {
    throw new Error(
      data?.error || 'Não foi possível carregar o capítulo do livro agora.',
    );
  }

  if (chapterCache.size > 40) {
    const oldest = chapterCache.keys().next().value;
    if (oldest) chapterCache.delete(oldest);
  }
  chapterCache.set(cacheKey, data);
  return data;
}

export async function translateWordInContext(
  payload: WordTranslationRequest,
  signal?: AbortSignal,
): Promise<WordTranslationResult> {
  if (signal?.aborted) {
    throw createAbortError();
  }

  const cached = getCachedWordTranslation(payload);
  if (cached) return cached;

  const cacheKey = buildTranslationCacheKey(payload);
  let entry = inFlightTranslations.get(cacheKey);

  if (!entry) {
    const controller = new AbortController();
    const requestPayload: WordTranslationRequest = {
      word: payload.word.trim(),
      sentence: payload.sentence.trim().slice(0, 700),
      bookTitle: payload.bookTitle.trim().slice(0, 160),
      targetLanguage: normalizeLanguageCode(payload.targetLanguage, payload.uiLanguage),
      uiLanguage: payload.uiLanguage,
    };

    const promise = (async (): Promise<WordTranslationResult> => {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('Faça login novamente para traduzir palavras.');
      }

      const idToken = await user.getIdToken();
      if (controller.signal.aborted) throw createAbortError();

      const res = await fetch('/api/reading/translate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify(requestPayload),
        signal: controller.signal,
      });

      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; result?: WordTranslationResult; error?: string }
        | null;

      if (!res.ok || !data?.ok || !data.result) {
        throw new Error(
          data?.error || 'Não foi possível traduzir esta palavra agora. Tente novamente.',
        );
      }

      setCachedWordTranslation(cacheKey, data.result);
      return data.result;
    })().finally(() => {
      inFlightTranslations.delete(cacheKey);
    });

    entry = { promise, controller, subscribers: 0 };
    inFlightTranslations.set(cacheKey, entry);
  }

  entry.subscribers += 1;
  if (!signal) {
    try {
      return await entry.promise;
    } finally {
      entry.subscribers -= 1;
    }
  }

  return new Promise<WordTranslationResult>((resolve, reject) => {
    let settled = false;
    const onAbort = () => {
      if (settled) return;
      settled = true;
      entry!.subscribers -= 1;
      if (entry!.subscribers <= 0) {
        entry!.controller.abort();
      }
      reject(createAbortError());
    };

    signal.addEventListener('abort', onAbort, { once: true });
    entry!.promise.then(
      (res) => {
        if (settled) return;
        settled = true;
        signal.removeEventListener('abort', onAbort);
        entry!.subscribers -= 1;
        resolve(res);
      },
      (err) => {
        if (settled) return;
        settled = true;
        signal.removeEventListener('abort', onAbort);
        entry!.subscribers -= 1;
        reject(err);
      },
    );
  });
}

function playAudioUrl(url: string, seq: number, onPlaying?: () => void): Promise<boolean> {
  return new Promise((resolve) => {
    if (seq !== activePlaySeq) {
      resolve(false);
      return;
    }

    const audio = new Audio(url);
    activeAudio = audio;
    audio.preload = 'auto';

    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (activeAudio === audio) {
        activeAudio = null;
      }
      resolve(ok);
    };

    audio.onplaying = () => {
      if (seq === activePlaySeq) onPlaying?.();
    };
    audio.onended = () => finish(true);
    audio.onerror = () => finish(false);

    audio.play().catch(() => finish(false));
  });
}

async function fetchPronunciationBlobUrl(word: string): Promise<string | null> {
  const cleanWord = word.trim().replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
  if (!cleanWord) return null;
  const cacheKey = cleanWord.toLowerCase();

  const cached = pronunciationBlobCache.get(cacheKey);
  if (cached) return cached;

  // Fetch real American English MP3 via our cached backend proxy
  // (human US English dictionary MP3 when available, else natural en-US TTS MP3)
  try {
    const res = await fetch(`/api/reading/pronounce?word=${encodeURIComponent(cleanWord)}`);
    if (res.ok) {
      const ct = res.headers.get('content-type') || '';
      const blob = await res.blob();
      if (blob.size > 256 && (ct.includes('audio') || ct.includes('mpeg') || ct.includes('octet-stream'))) {
        const url = URL.createObjectURL(blob);
        cacheObjectUrl(cacheKey, url);
        return url;
      }
    }
  } catch {
    // Fall through to strict en-US browser fallback
  }

  return null;
}

export interface PronunciationCallbacks {
  onLoading?: () => void;
  onPlaying?: () => void;
}

/**
 * Plays natural American English (en-US) pronunciation for an English word.
 * Always independent of the user's profile language. Prevents duplicate overlapping playback.
 * Resolves `true` if audio played successfully, `false` if unavailable or canceled.
 */
export async function playEnglishPronunciation(
  word: string,
  _audioUrl?: string,
  callbacks?: PronunciationCallbacks,
): Promise<boolean> {
  // Stop any previously active audio to prevent overlap/duplication
  stopEnglishPronunciation();
  const seq = activePlaySeq;

  const cleanWord = word.trim().replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
  if (!cleanWord) return false;

  const cacheKey = cleanWord.toLowerCase();
  const alreadyCached = pronunciationBlobCache.has(cacheKey);
  if (!alreadyCached) {
    callbacks?.onLoading?.();
  }

  const blobUrl = await fetchPronunciationBlobUrl(cleanWord);
  if (seq !== activePlaySeq) return false;

  if (blobUrl) {
    const played = await playAudioUrl(blobUrl, seq, callbacks?.onPlaying);
    if (played) return true;
    if (seq !== activePlaySeq) return false;
  }

  // Last-resort offline fallback: strictly requires a verified English voice (never PT/ES/FR/etc.)
  callbacks?.onPlaying?.();
  return speakStrictEnglishFallback(cleanWord, 0.88);
}

export function resolveProfileTargetLanguage(
  nativeLanguage: string | undefined,
  interfaceLanguage: 'pt' | 'en' | 'es',
): string {
  return normalizeLanguageCode(nativeLanguage, interfaceLanguage);
}
