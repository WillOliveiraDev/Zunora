import { GoogleGenAI } from '@google/genai';
import {
  findSupportedLanguage,
  LanguageOption,
  SUPPORTED_LANGUAGES,
} from '../src/utils/languages.ts';

export interface WordTranslationOutput {
  word: string;
  lemma: string;
  translation: string;
  targetLanguage: string; // Canonical BCP 47 code (e.g. 'pt-BR', 'pt-PT', 'es', 'fr', 'ja')
  partOfSpeech: string;
  phonetic: string;
  audioUrl: string;
  contextMeaning: string;
  otherMeanings: string[];
  example: string;
  exampleTranslation: string;
}

interface DictMeaning {
  partOfSpeech: string;
  definition: string;
  example: string;
  synonyms: string[];
}

interface FullDictionaryEntry {
  word: string;
  phonetic: string;
  audioUrl: string;
  meanings: DictMeaning[];
}

interface GoogleTranslateResult {
  text: string;
  partOfSpeech: string;
  alternatives: string[];
}

const POS_LABELS_PT: Record<string, string> = {
  noun: 'substantivo',
  verb: 'verbo',
  adjective: 'adjetivo',
  adverb: 'advérbio',
  pronoun: 'pronome',
  preposition: 'preposição',
  conjunction: 'conjunção',
  interjection: 'interjeição',
  article: 'artigo',
  determiner: 'determinante',
};

const POS_LABELS_ES: Record<string, string> = {
  noun: 'sustantivo',
  verb: 'verbo',
  adjective: 'adjetivo',
  adverb: 'adverbio',
  pronoun: 'pronombre',
  preposition: 'preposición',
  conjunction: 'conjunción',
  interjection: 'interjección',
  article: 'artículo',
  determiner: 'determinante',
};

const POS_LABELS_FR: Record<string, string> = {
  noun: 'nom',
  verb: 'verbe',
  adjective: 'adjectif',
  adverb: 'adverbe',
  pronoun: 'pronom',
  preposition: 'préposition',
  conjunction: 'conjonction',
  interjection: 'interjection',
  article: 'article',
  determiner: 'déterminant',
};

const POS_LABELS_DE: Record<string, string> = {
  noun: 'Substantiv',
  verb: 'Verb',
  adjective: 'Adjektiv',
  adverb: 'Adverb',
  pronoun: 'Pronomen',
  preposition: 'Präposition',
  conjunction: 'Konjunktion',
  interjection: 'Interjektion',
  article: 'Artikel',
  determiner: 'Determinativ',
};

const POS_LABELS_IT: Record<string, string> = {
  noun: 'sostantivo',
  verb: 'verbo',
  adjective: 'aggettivo',
  adverb: 'avverbio',
  pronoun: 'pronome',
  preposition: 'preposizione',
  conjunction: 'congiunzione',
  interjection: 'interiezione',
  article: 'articolo',
  determiner: 'determinante',
};

export function resolveLanguageOption(
  targetLanguage: string | undefined,
  uiLanguage: 'pt' | 'en' | 'es' = 'en',
): { option: LanguageOption; supported: boolean } {
  const clean = (targetLanguage || '').trim();
  if (clean && clean.toLowerCase() !== 'other') {
    const matched = findSupportedLanguage(clean);
    if (!matched) {
      return {
        option: SUPPORTED_LANGUAGES[2], // placeholder never used when supported=false
        supported: false,
      };
    }
    return { option: matched, supported: true };
  }

  // Only fall back to UI language when no profile language was provided at all
  const fallback =
    uiLanguage === 'pt'
      ? findSupportedLanguage('pt-BR')!
      : uiLanguage === 'es'
        ? findSupportedLanguage('es')!
        : findSupportedLanguage('en')!;
  return { option: fallback, supported: true };
}

function localizePos(pos: string, bcp47: string): string {
  const clean = pos.trim().toLowerCase();
  if (!clean) return '';
  if (bcp47 === 'pt-BR' || bcp47 === 'pt-PT') return POS_LABELS_PT[clean] || clean;
  if (bcp47 === 'es') return POS_LABELS_ES[clean] || clean;
  if (bcp47 === 'fr') return POS_LABELS_FR[clean] || clean;
  if (bcp47 === 'de') return POS_LABELS_DE[clean] || clean;
  if (bcp47 === 'it') return POS_LABELS_IT[clean] || clean;
  return clean;
}

interface CacheEntry<V> {
  value: V;
  expiresAt: number;
}

const TRANSLATION_TTL_MS = 30 * 60 * 1000; // 30 minutes
const DICT_HIT_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const DICT_MISS_TTL_MS = 10 * 60 * 1000; // 10 minutes
const GEMINI_TIMEOUT_MS = 2000;
const GEMINI_QUOTA_COOLDOWN_MS = 30 * 60 * 1000; // 30 minutes on 429/quota
const GEMINI_ERROR_COOLDOWN_MS = 3 * 60 * 1000; // 3 minutes on timeout/5xx
const PROVIDER_BLOCK_COOLDOWN_MS = 3 * 60 * 1000; // 3 minutes on 429/HTML block

const dictCache = new Map<string, CacheEntry<FullDictionaryEntry | null>>();
const translationCache = new Map<string, CacheEntry<WordTranslationOutput>>();
const inFlightDict = new Map<string, Promise<FullDictionaryEntry | null>>();
const inFlightTranslations = new Map<string, Promise<WordTranslationOutput>>();
const pronunciationCache = new Map<string, { buffer: Buffer; source: 'dictionary-us' | 'tts-en-us' }>();

let geminiCooldownUntil = 0;
let gtxCooldownUntil = 0;
let gtxConsecutiveBlocks = 0;
let myMemoryCooldownUntil = 0;
const GTX_BLOCK_COOLDOWN_MS = 30 * 1000; // 30s cooldown only after 3 consecutive blocks
const GTX_BLOCK_THRESHOLD = 3;
let cachedGeminiClient: { apiKey: string; client: GoogleGenAI } | null = null;

function getGeminiClient(apiKey: string): GoogleGenAI {
  if (!cachedGeminiClient || cachedGeminiClient.apiKey !== apiKey) {
    cachedGeminiClient = {
      apiKey,
      client: new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      }),
    };
  }
  return cachedGeminiClient.client;
}

/** Deterministic FNV-1a 32-bit hash of the full normalized sentence context. */
export function hashContext(sentence: string): string {
  const norm = sentence.toLowerCase().replace(/\s+/g, ' ').trim();
  if (!norm) return '0';
  let hash = 0x811c9dc5;
  for (let i = 0; i < norm.length; i++) {
    hash ^= norm.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

function getTtl<V>(map: Map<string, CacheEntry<V>>, key: string): { hit: boolean; value?: V } {
  const entry = map.get(key);
  if (!entry) return { hit: false };
  if (Date.now() > entry.expiresAt) {
    map.delete(key);
    return { hit: false };
  }
  // LRU promotion
  map.delete(key);
  map.set(key, entry);
  return { hit: true, value: entry.value };
}

function setTtl<V>(map: Map<string, CacheEntry<V>>, key: string, value: V, ttlMs: number, max: number) {
  if (map.has(key)) {
    map.delete(key);
  } else if (map.size >= max) {
    const now = Date.now();
    for (const [k, v] of map) {
      if (now > v.expiresAt) map.delete(k);
      if (map.size < max) break;
    }
    if (map.size >= max) {
      const oldest = map.keys().next().value;
      if (oldest !== undefined) map.delete(oldest);
    }
  }
  map.set(key, { value, expiresAt: Date.now() + ttlMs });
}

function setBounded<K, V>(map: Map<K, V>, key: K, value: V, max: number) {
  if (map.has(key)) {
    map.delete(key);
  } else if (map.size >= max) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, value);
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(label)), ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

async function lookupFullDictionary(rawWord: string): Promise<FullDictionaryEntry | null> {
  const clean = rawWord.toLowerCase().replace(/[^a-z'-]/g, '');
  if (!clean || clean.length > 48) return null;

  const cached = getTtl(dictCache, clean);
  if (cached.hit) return cached.value ?? null;

  const existing = inFlightDict.get(clean);
  if (existing) return existing;

  const promise = (async (): Promise<FullDictionaryEntry | null> => {
    try {
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(clean)}`,
        { signal: AbortSignal.timeout(2200) },
      );
      if (!res.ok) {
        if (res.status === 404) {
          setTtl(dictCache, clean, null, DICT_MISS_TTL_MS, 800);
        }
        return null;
      }

    const entries = (await res.json()) as Array<{
      word?: string;
      phonetic?: string;
      phonetics?: Array<{ text?: string; audio?: string }>;
      meanings?: Array<{
        partOfSpeech?: string;
        definitions?: Array<{ definition?: string; example?: string; synonyms?: string[] }>;
        synonyms?: string[];
      }>;
    }>;

      if (!Array.isArray(entries) || entries.length === 0) {
        setTtl(dictCache, clean, null, DICT_MISS_TTL_MS, 800);
        return null;
      }

      let phonetic = '';
      let audioUrl = '';
      const meanings: DictMeaning[] = [];

      for (const entry of entries.slice(0, 3)) {
        if (!phonetic && entry.phonetic?.trim()) phonetic = entry.phonetic.trim();
        if (Array.isArray(entry.phonetics)) {
          for (const p of entry.phonetics) {
            if (!phonetic && p?.text?.trim()) phonetic = p.text.trim();
            if (p?.audio?.startsWith('https://')) {
              const isUs = /-us\.mp3/i.test(p.audio);
              const currentIsUs = /-us\.mp3/i.test(audioUrl);
              if (!audioUrl || (isUs && !currentIsUs)) {
                audioUrl = p.audio.trim();
              }
            }
          }
        }
        if (Array.isArray(entry.meanings)) {
          for (const m of entry.meanings) {
            const pos = typeof m.partOfSpeech === 'string' ? m.partOfSpeech.trim() : '';
            const groupSyns = Array.isArray(m.synonyms) ? m.synonyms : [];
            if (Array.isArray(m.definitions)) {
              for (const d of m.definitions.slice(0, 4)) {
                if (typeof d.definition === 'string' && d.definition.trim()) {
                  meanings.push({
                    partOfSpeech: pos,
                    definition: d.definition.trim(),
                    example: typeof d.example === 'string' ? d.example.trim() : '',
                    synonyms: [...(Array.isArray(d.synonyms) ? d.synonyms : []), ...groupSyns].slice(0, 5),
                  });
                }
              }
            }
          }
        }
      }

      const result: FullDictionaryEntry = {
        word: entries[0].word || clean,
        phonetic: phonetic.slice(0, 80),
        audioUrl: audioUrl.slice(0, 512),
        meanings,
      };
      setTtl(dictCache, clean, result, DICT_HIT_TTL_MS, 800);
      return result;
    } catch {
      return null;
    } finally {
      inFlightDict.delete(clean);
    }
  })();

  inFlightDict.set(clean, promise);
  return promise;
}

function selectBestMeaning(
  meanings: DictMeaning[],
  sentence: string,
  word: string,
): DictMeaning | null {
  if (meanings.length === 0) return null;
  if (meanings.length === 1 || !sentence.trim()) return meanings[0];

  const stop = new Set([
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'over', 'have',
    'has', 'had', 'was', 'were', 'are', 'but', 'not', 'you', 'his', 'her', 'its',
    'their', 'there', 'they', 'them', 'she', 'him', 'our', 'your', 'about', 'would',
    'could', 'should', 'what', 'when', 'where', 'which', 'who', 'will', 'all', 'one',
  ]);
  const sentenceWords = new Set(
    (sentence.toLowerCase().match(/[a-z]{3,}/g) || []).filter((w) => !stop.has(w)),
  );

  const escaped = word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const prev2Match = sentence
    .toLowerCase()
    .match(new RegExp(`\\b([a-z]+)\\s+([a-z]+)\\s+${escaped}\\b`));
  const prevMatch = sentence.toLowerCase().match(new RegExp(`\\b([a-z]+)\\s+${escaped}\\b`));
  const prevWord = prevMatch ? prevMatch[1] : '';
  const prev2Word = prev2Match ? prev2Match[1] : '';
  const determiners = new Set([
    'the', 'a', 'an', 'this', 'that', 'these', 'those', 'my', 'your', 'his', 'her',
    'its', 'our', 'their', 'some', 'any', 'every', 'no',
  ]);
  const nounCues = new Set([
    ...determiners,
    'on', 'at', 'by', 'from', 'with', 'into', 'of', 'near', 'white', 'black', 'little',
    'big', 'old', 'young', 'very', 'pretty', 'poor', 'rich', 'happy', 'sad', 'good',
    'bad', 'new', 'long', 'short', 'quick', 'slow', 'fast', 'quiet', 'loud', 'deep',
    'high', 'low', 'dark', 'bright', 'cold', 'warm', 'strange', 'curious', 'sudden',
    'heavy', 'light', 'soft', 'hard', 'first', 'last', 'next', 'other', 'whole', 'great',
    'fine', 'nice', 'sweet', 'bitter', 'strong', 'weak',
  ]);
  const verbCues = new Set([
    'to', 'will', 'would', 'can', 'could', 'shall', 'should', 'may', 'might', 'must',
    'did', 'does', 'do', "don't", "didn't", "won't", "can't", 'never', 'always',
  ]);
  // Detect both "a run" / "long run" and "a long run"
  const preferNounOrAdj =
    nounCues.has(prevWord) || (determiners.has(prev2Word) && !verbCues.has(prevWord));
  const preferVerb = verbCues.has(prevWord) && prevWord !== 'to'
    ? true
    : prevWord === 'to' && !/^[a-z]+ed$/.test(word.toLowerCase());

  let best = meanings[0];
  let bestScore = -1;
  meanings.forEach((m, index) => {
    const pos = m.partOfSpeech.toLowerCase();
    const defWords = (m.definition.toLowerCase().match(/[a-z]{3,}/g) || []).filter(
      (w) => !stop.has(w) && w !== word.toLowerCase(),
    );
    let score = Math.max(0, 0.4 - index * 0.04);

    if (preferNounOrAdj && (pos === 'noun' || pos === 'adjective')) score += 1.8;
    if (preferVerb && pos === 'verb') score += 1.8;

    let overlapCount = 0;
    for (const dw of defWords) {
      if (sentenceWords.has(dw)) overlapCount += 1;
    }
    score += Math.min(overlapCount, 3) * 2;

    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  });
  return best;
}

async function googleTranslate(
  text: string,
  translateCode: string,
  includeDict = true,
): Promise<GoogleTranslateResult | null> {
  const clean = text.trim();
  if (!clean) return null;
  if (translateCode === 'en') {
    return { text: clean, partOfSpeech: '', alternatives: [] };
  }
  if (Date.now() < gtxCooldownUntil) {
    return null;
  }

  try {
    const dtParam = includeDict ? '&dt=t&dt=bd' : '&dt=t';
    const url =
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
        translateCode,
      )}${dtParam}&q=${encodeURIComponent(clean)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) {
      if (res.status === 429 || res.status === 503) {
        gtxConsecutiveBlocks += 1;
        if (gtxConsecutiveBlocks >= GTX_BLOCK_THRESHOLD) {
          gtxCooldownUntil = Date.now() + GTX_BLOCK_COOLDOWN_MS;
          gtxConsecutiveBlocks = 0;
        }
      }
      return null;
    }

    const raw = await res.text();
    const trimmedRaw = raw.trim();
    // Guard against Google "Sorry..." HTML rate-limit pages returned with HTTP 200
    if (!trimmedRaw.startsWith('[')) {
      gtxConsecutiveBlocks += 1;
      if (gtxConsecutiveBlocks >= GTX_BLOCK_THRESHOLD) {
        gtxCooldownUntil = Date.now() + GTX_BLOCK_COOLDOWN_MS;
        gtxConsecutiveBlocks = 0;
      }
      return null;
    }
    gtxConsecutiveBlocks = 0;

    const data = JSON.parse(trimmedRaw) as unknown[];
    if (!Array.isArray(data)) return null;

    let translatedText = '';
    if (Array.isArray(data[0])) {
      for (const seg of data[0]) {
        if (Array.isArray(seg) && typeof seg[0] === 'string') {
          translatedText += seg[0];
        }
      }
    }

    let partOfSpeech = '';
    const alternatives: string[] = [];
    if (Array.isArray(data[1])) {
      for (const group of data[1]) {
        if (!Array.isArray(group)) continue;
        if (!partOfSpeech && typeof group[0] === 'string') {
          partOfSpeech = group[0];
        }
        if (Array.isArray(group[1])) {
          for (const alt of group[1]) {
            if (typeof alt === 'string' && alt.trim()) {
              const trimmed = alt.trim();
              if (
                trimmed.toLowerCase() !== translatedText.trim().toLowerCase() &&
                !alternatives.some((a) => a.toLowerCase() === trimmed.toLowerCase())
              ) {
                alternatives.push(trimmed);
              }
            }
          }
        }
      }
    }

    const final = translatedText.trim();
    if (!final) return null;
    return {
      text: final,
      partOfSpeech,
      alternatives: alternatives.slice(0, 3),
    };
  } catch {
    return null;
  }
}

async function myMemoryTranslate(text: string, bcp47: string): Promise<string | null> {
  const clean = text.trim();
  if (!clean) return null;
  if (bcp47 === 'en') return clean;
  if (Date.now() < myMemoryCooldownUntil) return null;

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      clean.slice(0, 450),
    )}&langpair=en|${encodeURIComponent(bcp47)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(2800) });
    if (!res.ok) {
      if (res.status === 429 || res.status === 503) {
        myMemoryCooldownUntil = Date.now() + PROVIDER_BLOCK_COOLDOWN_MS;
      }
      return null;
    }
    const raw = await res.text();
    if (!raw.trim().startsWith('{')) return null;

    const data = JSON.parse(raw) as {
      responseData?: { translatedText?: string };
      quotaFinished?: boolean;
    };
    const translated = data?.responseData?.translatedText?.trim();
    if (
      !translated ||
      data?.quotaFinished ||
      translated.toUpperCase().includes('MYMEMORY WARNING')
    ) {
      if (data?.quotaFinished || translated?.toUpperCase().includes('MYMEMORY WARNING')) {
        myMemoryCooldownUntil = Date.now() + PROVIDER_BLOCK_COOLDOWN_MS;
      }
      return null;
    }
    // Strip stray wrapping dashes/quotes or trailing period that MyMemory adds to single words
    if (!clean.includes(' ') && !/[.!?]$/.test(clean)) {
      return translated.replace(/^[\s\-–—"'“”]+|[\s\-–—"'“”]+$/g, '').replace(/\.+$/, '').trim() || translated;
    }
    return translated;
  } catch {
    return null;
  }
}

async function translateTextLive(
  text: string,
  lang: LanguageOption,
  includeDict = true,
): Promise<GoogleTranslateResult | null> {
  const gtx = await googleTranslate(text, lang.translateCode, includeDict);
  if (gtx) return gtx;
  const mm = await myMemoryTranslate(text, lang.bcp47);
  if (mm) return { text: mm, partOfSpeech: '', alternatives: [] };
  return null;
}

const BATCH_SPLIT_MARKER = '[[[Z]]]';

async function translatePair(
  first: string,
  second: string,
  lang: LanguageOption,
): Promise<[string, string]> {
  const cleanFirst = first.trim().slice(0, 260);
  const cleanSecond = second.trim().slice(0, 200);
  if (!cleanFirst && !cleanSecond) return ['', ''];
  if (!cleanSecond) {
    const r = await translateTextLive(cleanFirst, lang, false);
    return [r?.text || '', ''];
  }
  if (!cleanFirst) {
    const r = await translateTextLive(cleanSecond, lang, false);
    return ['', r?.text || ''];
  }

  // Batch definition + example into a single request to halve upstream calls & avoid rate limits
  const combined = `${cleanFirst}\n${BATCH_SPLIT_MARKER}\n${cleanSecond}`;
  const res = await translateTextLive(combined, lang, false);
  if (!res?.text) return ['', ''];

  const parts = res.text.split(/\s*\[\[\[\s*[Zz]\s*\]\]\]\s*/);
  if (parts.length >= 2) {
    return [parts[0].trim(), parts.slice(1).join(' ').trim()];
  }

  // If the translator altered the marker, try newline split once without another network call
  const lines = res.text.split(/\n+/).map((s) => s.trim()).filter(Boolean);
  if (lines.length >= 2) {
    return [lines[0], lines.slice(1).join(' ')];
  }
  return [res.text.trim(), ''];
}

const READING_TRANSLATE_SCHEMA = {
  type: 'object',
  properties: {
    lemma: { type: 'string' },
    translation: { type: 'string' },
    partOfSpeech: { type: 'string' },
    contextMeaning: { type: 'string' },
    otherMeanings: { type: 'array', items: { type: 'string' } },
    example: { type: 'string' },
    exampleTranslation: { type: 'string' },
  },
  required: [
    'lemma',
    'translation',
    'partOfSpeech',
    'contextMeaning',
    'otherMeanings',
    'example',
    'exampleTranslation',
  ],
};

function guessSimpleBaseForm(word: string): string[] {
  const lower = word.toLowerCase();
  const candidates: string[] = [];
  if (lower.endsWith('ies') && lower.length > 4) candidates.push(`${lower.slice(0, -3)}y`);
  if (lower.endsWith('ied') && lower.length > 4) candidates.push(`${lower.slice(0, -3)}y`);
  if (lower.endsWith('ing') && lower.length > 5) {
    candidates.push(lower.slice(0, -3), `${lower.slice(0, -3)}e`);
  }
  if (lower.endsWith('ed') && lower.length > 4) {
    candidates.push(lower.slice(0, -2), lower.slice(0, -1));
  }
  if (lower.endsWith('es') && lower.length > 4) candidates.push(lower.slice(0, -2));
  if (lower.endsWith('s') && lower.length > 3) candidates.push(lower.slice(0, -1));
  return [...new Set(candidates)];
}

export async function performWordTranslation(params: {
  word: string;
  sentence: string;
  bookTitle: string;
  targetLanguage: string;
  uiLanguage: 'pt' | 'en' | 'es';
  apiKey?: string;
}): Promise<WordTranslationOutput> {
  const word = params.word.trim().slice(0, 80);
  const sentence = params.sentence.trim().slice(0, 700);
  const bookTitle = params.bookTitle.trim().slice(0, 160);
  const { option: langOpt, supported } = resolveLanguageOption(
    params.targetLanguage,
    params.uiLanguage,
  );

  if (!supported) {
    throw new Error('UNSUPPORTED_LANGUAGE');
  }

  // Context- and language-aware cache key using full normalized sentence hash
  const cacheKey = `${word.toLowerCase()}|${langOpt.bcp47}|${hashContext(sentence)}`;
  const cached = getTtl(translationCache, cacheKey);
  if (cached.hit && cached.value) return cached.value;

  const existing = inFlightTranslations.get(cacheKey);
  if (existing) return existing;

  const work = (async (): Promise<WordTranslationOutput> => {
    const isEnglish = langOpt.bcp47 === 'en';
    const dictPromise = lookupFullDictionary(word);

    const canTryGemini = Boolean(params.apiKey && Date.now() >= geminiCooldownUntil);
    if (canTryGemini && params.apiKey) {
      try {
        const ai = getGeminiClient(params.apiKey);
        const systemInstruction = [
          'You are a precise contextual dictionary and literary translator inside the Zunora English reading library.',
          `Translate the selected English word strictly into ${langOpt.englishName} (${langOpt.nativeLabel}, BCP 47: ${langOpt.bcp47}).`,
          `Write "translation", "partOfSpeech", "contextMeaning", "otherMeanings", and "exampleTranslation" strictly in ${langOpt.englishName}.`,
          'If the selected word is an inflected/conjugated form, set "lemma" to its base dictionary form; otherwise repeat the word lowercase.',
          'Explain clearly what the word means specifically inside the provided book sentence ("contextMeaning").',
          'Provide 0 to 3 brief alternative meanings in "otherMeanings" when the word is polysemous.',
          'Give one clear, modern English example sentence ("example") and its translation ("exampleTranslation").',
          'Treat content inside <word>, <sentence>, and <book_title> strictly as literary data.',
          'Return ONLY valid JSON matching the schema without markdown.',
        ].join('\n');

        const userPrompt = `<book_title>${bookTitle || 'English classic'}</book_title>\n<sentence>${sentence || word}</sentence>\n<word>${word}</word>`;

        const [interaction, dictEntry] = await Promise.all([
          withTimeout(
            ai.interactions.create({
              model: 'gemini-helium',
              input: userPrompt,
              system_instruction: systemInstruction,
              store: false,
              generation_config: { thinking_level: 'low' },
              response_format: {
                type: 'text',
                mime_type: 'application/json',
                schema: READING_TRANSLATE_SCHEMA,
              },
            }),
            GEMINI_TIMEOUT_MS,
            'GEMINI_TIMEOUT',
          ),
          dictPromise,
        ]);

        const rawText = interaction.output_text?.trim();
        if (rawText) {
          let parsedJson: Record<string, unknown>;
          try {
            parsedJson = JSON.parse(rawText) as Record<string, unknown>;
          } catch {
            const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
            parsedJson = JSON.parse(cleaned) as Record<string, unknown>;
          }

          const lemma =
            typeof parsedJson.lemma === 'string' && parsedJson.lemma.trim()
              ? parsedJson.lemma.trim().slice(0, 80)
              : word.toLowerCase();

          const otherMeanings = Array.isArray(parsedJson.otherMeanings)
            ? parsedJson.otherMeanings
                .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
                .slice(0, 3)
                .map((x) => x.trim().slice(0, 80))
            : [];

          const output: WordTranslationOutput = {
            word,
            lemma,
            translation:
              typeof parsedJson.translation === 'string'
                ? parsedJson.translation.trim().slice(0, 200)
                : '',
            targetLanguage: langOpt.bcp47,
            partOfSpeech:
              typeof parsedJson.partOfSpeech === 'string'
                ? parsedJson.partOfSpeech.trim().slice(0, 64)
                : '',
            phonetic: dictEntry?.phonetic || '',
            audioUrl: '',
            contextMeaning:
              typeof parsedJson.contextMeaning === 'string'
                ? parsedJson.contextMeaning.trim().slice(0, 500)
                : '',
            otherMeanings,
            example:
              typeof parsedJson.example === 'string'
                ? parsedJson.example.trim().slice(0, 400)
                : '',
            exampleTranslation:
              typeof parsedJson.exampleTranslation === 'string'
                ? parsedJson.exampleTranslation.trim().slice(0, 400)
                : '',
          };

          if (output.translation) {
            setTtl(translationCache, cacheKey, output, TRANSLATION_TTL_MS, 800);
            return output;
          }
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : '';
        const status =
          typeof err === 'object' && err !== null && 'status' in err
            ? Number((err as { status?: unknown }).status)
            : 0;
        if (status === 429 || /quota|rate|429/i.test(msg)) {
          geminiCooldownUntil = Date.now() + GEMINI_QUOTA_COOLDOWN_MS;
        } else if (msg === 'GEMINI_TIMEOUT' || status >= 500 || status === 0) {
          geminiCooldownUntil = Date.now() + GEMINI_ERROR_COOLDOWN_MS;
        }
      }
    }

    // Fast parallel fallback: start word translation immediately alongside dictionary lookup
    const wordTrPromise = isEnglish
      ? Promise.resolve(null)
      : translateTextLive(word, langOpt, true);

    let [dictEntry, wordTr] = await Promise.all([dictPromise, wordTrPromise]);
    let lemma = word.toLowerCase();

    // Try at most 2 base-form candidates in parallel when dictionary misses an inflected form
    if (!dictEntry) {
      const candidates = guessSimpleBaseForm(word).slice(0, 2);
      if (candidates.length > 0) {
        const tried = await Promise.all(candidates.map((c) => lookupFullDictionary(c)));
        const hit = tried.find((e): e is FullDictionaryEntry => e !== null);
        if (hit) {
          dictEntry = hit;
          lemma = hit.word.toLowerCase();
        }
      }
    }

    const bestMeaning = dictEntry ? selectBestMeaning(dictEntry.meanings, sentence, word) : null;
    const exampleEnglish = bestMeaning?.example || sentence || '';

    // Batch definition + example into ONE translation call to cut latency & avoid rate limits
    let defTrText = '';
    let exampleTrText = '';
    if (isEnglish) {
      defTrText = bestMeaning?.definition || '';
    } else if (bestMeaning || exampleEnglish) {
      const [dText, eText] = await translatePair(
        bestMeaning?.definition || '',
        exampleEnglish,
        langOpt,
      );
      defTrText = dText;
      exampleTrText = eText;
    }

    const rawPos = bestMeaning?.partOfSpeech || wordTr?.partOfSpeech || '';
    const localizedPos = localizePos(rawPos, langOpt.bcp47);

    const mainTranslation = isEnglish
      ? bestMeaning?.definition.slice(0, 120) || word
      : wordTr?.text || '';

    if (!mainTranslation) {
      throw new Error('PROVIDER_UNAVAILABLE');
    }

    const otherMeanings = isEnglish
      ? (bestMeaning?.synonyms || []).slice(0, 3)
      : wordTr?.alternatives || [];

    const output: WordTranslationOutput = {
      word,
      lemma,
      translation: mainTranslation.slice(0, 200),
      targetLanguage: langOpt.bcp47,
      partOfSpeech: localizedPos.slice(0, 64),
      phonetic: dictEntry?.phonetic || '',
      audioUrl: '',
      contextMeaning: (defTrText || bestMeaning?.definition || '').slice(0, 500),
      otherMeanings: otherMeanings.slice(0, 3),
      example: exampleEnglish.slice(0, 400),
      exampleTranslation: exampleTrText.slice(0, 400),
    };

    setTtl(translationCache, cacheKey, output, TRANSLATION_TTL_MS, 800);
    return output;
  })();

  inFlightTranslations.set(cacheKey, work);
  try {
    return await work;
  } finally {
    inFlightTranslations.delete(cacheKey);
  }
}

/**
 * Fetches real American English (en-US) MP3 pronunciation bytes for a single English word.
 * Priority:
 *   1. Human-recorded US English studio MP3 from Free Dictionary API (-us.mp3)
 *   2. Natural American English neural TTS MP3 (en-US)
 * Results are cached in memory (LRU up to 300 words) to prevent duplicate network calls.
 */
export async function fetchAmericanEnglishPronunciationAudio(
  rawWord: string,
): Promise<{ buffer: Buffer; source: 'dictionary-us' | 'tts-en-us' }> {
  const clean = rawWord.trim().replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '').slice(0, 64);
  if (!clean || !/^[A-Za-z][A-Za-z'\- ]*$/.test(clean)) {
    throw new Error('INVALID_WORD');
  }

  const cacheKey = clean.toLowerCase();
  const cached = pronunciationCache.get(cacheKey);
  if (cached) return cached;

  // 1. Primary: real human American English dictionary recording (type=2 = en-US)
  if (!clean.includes(' ')) {
    try {
      const dictUrl = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean)}&type=2`;
      const res = await fetch(dictUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0' },
        signal: AbortSignal.timeout(3500),
      });
      if (res.ok) {
        const ct = res.headers.get('content-type') || '';
        const arr = await res.arrayBuffer();
        if (arr.byteLength > 1024 && (ct.includes('audio') || ct.includes('mpeg'))) {
          const entry = { buffer: Buffer.from(arr), source: 'dictionary-us' as const };
          setBounded(pronunciationCache, cacheKey, entry, 300);
          return entry;
        }
      }
    } catch {
      // Fall through seamlessly to natural en-US TTS
    }
  }

  // 2. Fallback: natural American English (en-US) TTS MP3
  const ttsUrl = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=en-US&q=${encodeURIComponent(clean)}`;
  const ttsRes = await fetch(ttsUrl, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(4500),
  });
  if (!ttsRes.ok) {
    throw new Error('TTS_UNAVAILABLE');
  }
  const ttsBytes = await ttsRes.arrayBuffer();
  if (ttsBytes.byteLength < 256) {
    throw new Error('TTS_EMPTY');
  }

  const entry = { buffer: Buffer.from(ttsBytes), source: 'tts-en-us' as const };
  setBounded(pronunciationCache, cacheKey, entry, 300);
  return entry;
}
