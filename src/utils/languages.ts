import type { InterfaceLanguage } from '../types/user.ts';

export interface LanguageOption {
  /** Canonical BCP 47 language tag stored in Firestore `publicProfiles.nativeLanguage` */
  bcp47: string;
  /** Language name displayed natively to users */
  nativeLabel: string;
  /** English name for internal clarity and AI prompt targeting */
  englishName: string;
  /** Target language code passed to live translation providers */
  translateCode: string;
  /** Closest available full UI translation bundle */
  uiLang: InterfaceLanguage;
  /** Text direction for displaying translated snippets cleanly */
  dir: 'ltr' | 'rtl';
}

export const SUPPORTED_LANGUAGES: readonly LanguageOption[] = [
  { bcp47: 'pt-BR', nativeLabel: 'Português (Brasil)', englishName: 'Brazilian Portuguese', translateCode: 'pt-BR', uiLang: 'pt', dir: 'ltr' },
  { bcp47: 'pt-PT', nativeLabel: 'Português (Portugal)', englishName: 'European Portuguese', translateCode: 'pt-PT', uiLang: 'pt', dir: 'ltr' },
  { bcp47: 'en', nativeLabel: 'English', englishName: 'English', translateCode: 'en', uiLang: 'en', dir: 'ltr' },
  { bcp47: 'es', nativeLabel: 'Español', englishName: 'Spanish', translateCode: 'es', uiLang: 'es', dir: 'ltr' },
  { bcp47: 'fr', nativeLabel: 'Français', englishName: 'French', translateCode: 'fr', uiLang: 'en', dir: 'ltr' },
  { bcp47: 'de', nativeLabel: 'Deutsch', englishName: 'German', translateCode: 'de', uiLang: 'en', dir: 'ltr' },
  { bcp47: 'it', nativeLabel: 'Italiano', englishName: 'Italian', translateCode: 'it', uiLang: 'en', dir: 'ltr' },
  { bcp47: 'ja', nativeLabel: '日本語', englishName: 'Japanese', translateCode: 'ja', uiLang: 'en', dir: 'ltr' },
  { bcp47: 'zh-CN', nativeLabel: '中文 (简体)', englishName: 'Simplified Chinese', translateCode: 'zh-CN', uiLang: 'en', dir: 'ltr' },
  { bcp47: 'zh-TW', nativeLabel: '中文 (繁體)', englishName: 'Traditional Chinese', translateCode: 'zh-TW', uiLang: 'en', dir: 'ltr' },
  { bcp47: 'ko', nativeLabel: '한국어', englishName: 'Korean', translateCode: 'ko', uiLang: 'en', dir: 'ltr' },
  { bcp47: 'ar', nativeLabel: 'العربية', englishName: 'Arabic', translateCode: 'ar', uiLang: 'en', dir: 'rtl' },
  { bcp47: 'hi', nativeLabel: 'हिन्दी', englishName: 'Hindi', translateCode: 'hi', uiLang: 'en', dir: 'ltr' },
  { bcp47: 'ru', nativeLabel: 'Русский', englishName: 'Russian', translateCode: 'ru', uiLang: 'en', dir: 'ltr' },
  { bcp47: 'tr', nativeLabel: 'Türkçe', englishName: 'Turkish', translateCode: 'tr', uiLang: 'en', dir: 'ltr' },
  { bcp47: 'nl', nativeLabel: 'Nederlands', englishName: 'Dutch', translateCode: 'nl', uiLang: 'en', dir: 'ltr' },
  { bcp47: 'pl', nativeLabel: 'Polski', englishName: 'Polish', translateCode: 'pl', uiLang: 'en', dir: 'ltr' },
  { bcp47: 'uk', nativeLabel: 'Українська', englishName: 'Ukrainian', translateCode: 'uk', uiLang: 'en', dir: 'ltr' },
  { bcp47: 'sv', nativeLabel: 'Svenska', englishName: 'Swedish', translateCode: 'sv', uiLang: 'en', dir: 'ltr' },
  { bcp47: 'bn', nativeLabel: 'বাংলা', englishName: 'Bengali', translateCode: 'bn', uiLang: 'en', dir: 'ltr' },
] as const;

const BY_BCP47_LOWER = new Map<string, LanguageOption>(
  SUPPORTED_LANGUAGES.map((lang) => [lang.bcp47.toLowerCase(), lang]),
);

const ALIAS_TO_BCP47: Record<string, string> = {
  // Portuguese
  pt: 'pt-BR',
  'pt-br': 'pt-BR',
  'pt_br': 'pt-BR',
  portuguese: 'pt-BR',
  portugues: 'pt-BR',
  'português': 'pt-BR',
  'português (brasil)': 'pt-BR',
  'portugues (brasil)': 'pt-BR',
  'brazilian portuguese': 'pt-BR',
  'pt-pt': 'pt-PT',
  'pt_pt': 'pt-PT',
  'português (portugal)': 'pt-PT',
  'portugues (portugal)': 'pt-PT',
  'european portuguese': 'pt-PT',
  // English
  en: 'en',
  'en-us': 'en',
  'en-gb': 'en',
  english: 'en',
  ingles: 'en',
  'inglês': 'en',
  // Spanish
  es: 'es',
  'es-es': 'es',
  'es-mx': 'es',
  'es-419': 'es',
  spanish: 'es',
  espanol: 'es',
  'español': 'es',
  // French
  fr: 'fr',
  'fr-fr': 'fr',
  french: 'fr',
  frances: 'fr',
  'français': 'fr',
  // German
  de: 'de',
  'de-de': 'de',
  german: 'de',
  alemao: 'de',
  'alemão': 'de',
  deutsch: 'de',
  // Italian
  it: 'it',
  'it-it': 'it',
  italian: 'it',
  italiano: 'it',
  // Japanese
  ja: 'ja',
  'ja-jp': 'ja',
  japanese: 'ja',
  japones: 'ja',
  'japonês': 'ja',
  '日本語': 'ja',
  // Chinese Simplified & Traditional
  zh: 'zh-CN',
  'zh-cn': 'zh-CN',
  'zh_cn': 'zh-CN',
  'zh-hans': 'zh-CN',
  'zh-sg': 'zh-CN',
  mandarin: 'zh-CN',
  chinese: 'zh-CN',
  'simplified chinese': 'zh-CN',
  chines: 'zh-CN',
  'chinês': 'zh-CN',
  '中文': 'zh-CN',
  '中文 (简体)': 'zh-CN',
  'zh-tw': 'zh-TW',
  'zh_tw': 'zh-TW',
  'zh-hant': 'zh-TW',
  'zh-hk': 'zh-TW',
  'traditional chinese': 'zh-TW',
  '中文 (繁體)': 'zh-TW',
  // Korean
  ko: 'ko',
  'ko-kr': 'ko',
  korean: 'ko',
  coreano: 'ko',
  '한국어': 'ko',
  // Arabic
  ar: 'ar',
  'ar-sa': 'ar',
  arabic: 'ar',
  arabe: 'ar',
  'árabe': 'ar',
  'العربية': 'ar',
  // Hindi
  hi: 'hi',
  'hi-in': 'hi',
  hindi: 'hi',
  'हिन्दी': 'hi',
  // Russian
  ru: 'ru',
  'ru-ru': 'ru',
  russian: 'ru',
  russo: 'ru',
  'русский': 'ru',
  // Turkish
  tr: 'tr',
  'tr-tr': 'tr',
  turkish: 'tr',
  turco: 'tr',
  'türkçe': 'tr',
  // Dutch
  nl: 'nl',
  'nl-nl': 'nl',
  dutch: 'nl',
  holandes: 'nl',
  'holandês': 'nl',
  nederlands: 'nl',
  // Polish
  pl: 'pl',
  'pl-pl': 'pl',
  polish: 'pl',
  polones: 'pl',
  'polonês': 'pl',
  polski: 'pl',
  // Ukrainian
  uk: 'uk',
  'uk-ua': 'uk',
  ukrainian: 'uk',
  ucraniano: 'uk',
  'українська': 'uk',
  // Swedish
  sv: 'sv',
  'sv-se': 'sv',
  swedish: 'sv',
  sueco: 'sv',
  svenska: 'sv',
  // Bengali
  bn: 'bn',
  'bn-bd': 'bn',
  'bn-in': 'bn',
  bengali: 'bn',
  'বাংলা': 'bn',
};

/**
 * Resolves any stored BCP 47 tag or legacy English/native name to a supported LanguageOption.
 * Returns null if the input does not match a supported language.
 */
export function findSupportedLanguage(raw?: string | null): LanguageOption | null {
  if (!raw) return null;
  const clean = raw.trim().toLowerCase();
  if (!clean || clean === 'other') return null;

  const exact = BY_BCP47_LOWER.get(clean);
  if (exact) return exact;

  const mapped = ALIAS_TO_BCP47[clean];
  if (mapped) {
    return BY_BCP47_LOWER.get(mapped.toLowerCase()) ?? null;
  }

  // Try matching just base tag if regional variant isn't explicitly listed
  const base = clean.split(/[-_]/)[0];
  if (base && base !== clean) {
    const baseMapped = ALIAS_TO_BCP47[base];
    if (baseMapped) {
      return BY_BCP47_LOWER.get(baseMapped.toLowerCase()) ?? null;
    }
  }

  return null;
}

export function normalizeLanguageCode(
  raw?: string | null,
  fallbackUiLang: InterfaceLanguage = 'pt',
): string {
  const found = findSupportedLanguage(raw);
  if (found) return found.bcp47;
  if (fallbackUiLang === 'es') return 'es';
  if (fallbackUiLang === 'en') return 'en';
  return 'pt-BR';
}

export function getLanguageOption(
  raw?: string | null,
  fallbackUiLang: InterfaceLanguage = 'pt',
): LanguageOption {
  const code = normalizeLanguageCode(raw, fallbackUiLang);
  return BY_BCP47_LOWER.get(code.toLowerCase()) ?? SUPPORTED_LANGUAGES[0];
}

export function getLanguageDisplayLabel(raw?: string | null): string {
  const found = findSupportedLanguage(raw);
  return found ? found.nativeLabel : (raw?.trim() || '—');
}

export function getLanguageDirection(raw?: string | null): 'ltr' | 'rtl' {
  return findSupportedLanguage(raw)?.dir ?? 'ltr';
}

export function isSameLanguage(a?: string | null, b?: string | null): boolean {
  const la = findSupportedLanguage(a);
  const lb = findSupportedLanguage(b);
  if (la && lb) return la.bcp47 === lb.bcp47;
  return (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();
}
