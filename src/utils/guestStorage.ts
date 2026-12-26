import { ReadingProgressRecord, VocabularyItemRecord } from '../types/reading.ts';
import { CefrLevel, FIELD_LIMITS, InterfaceLanguage, ThemePreference } from '../types/user.ts';
import { normalizeWordKey } from '../firebase/readingService.ts';
import { normalizeUsername, validateUsername } from './username.ts';

export const GUEST_USER_ID = 'local-guest';
export const GUEST_DATA_CHANGED_EVENT = 'zunora:guest-data-changed';

const KEYS = {
  active: 'zunora_guest_active_v1',
  profile: 'zunora_guest_profile_v1',
  progress: 'zunora_guest_progress_v1',
  favorites: 'zunora_guest_favorites_v1',
  vocabulary: 'zunora_guest_vocabulary_v1',
} as const;

export interface GuestProfile {
  isLocalGuest: true;
  displayName: string;
  username: string;
  avatarDataUrl: string;
  englishLevel: CefrLevel;
  nativeLanguage: string;
  interfaceLanguage: InterfaceLanguage;
  themePreference: ThemePreference;
  bio: string;
  interests: string[];
  hasCustomProfile: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface GuestDataSnapshot {
  active: boolean;
  profile: GuestProfile | null;
  progressMap: Record<string, ReadingProgressRecord>;
  favoriteIds: string[];
  vocabulary: VocabularyItemRecord[];
}

const VALID_LEVELS = new Set<CefrLevel>(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);

function hasWindow(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function emitGuestDataChanged(): void {
  if (!hasWindow()) return;
  window.dispatchEvent(new CustomEvent(GUEST_DATA_CHANGED_EVENT));
}

function readJson<T>(key: string, fallback: T): T {
  if (!hasWindow()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): boolean {
  if (!hasWindow()) return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function createDefaultGuestProfile(
  interfaceLanguage: InterfaceLanguage = 'pt',
  themePreference: ThemePreference = 'dark',
): GuestProfile {
  const now = Date.now();
  return {
    isLocalGuest: true,
    displayName: interfaceLanguage === 'pt' ? 'Visitante' : interfaceLanguage === 'es' ? 'Visitante' : 'Guest Reader',
    username: '',
    avatarDataUrl: '',
    englishLevel: 'A1',
    nativeLanguage:
      interfaceLanguage === 'pt' ? 'pt-BR' : interfaceLanguage === 'es' ? 'es' : 'en',
    interfaceLanguage,
    themePreference,
    bio: '',
    interests: [],
    hasCustomProfile: false,
    createdAtMs: now,
    updatedAtMs: now,
  };
}

function sanitizeGuestAvatar(dataUrl?: string): string {
  if (!dataUrl || typeof dataUrl !== 'string') return '';
  const trimmed = dataUrl.trim();
  if (!trimmed.startsWith('data:image/')) return '';
  if (trimmed.length > FIELD_LIMITS.avatarDataUrlMax) return '';
  return trimmed;
}

function sanitizeGuestUsername(raw?: string): string {
  if (!raw || typeof raw !== 'string') return '';
  const normalized = normalizeUsername(raw);
  if (!normalized) return '';
  return validateUsername(normalized).valid ? normalized : '';
}

function sanitizeInterests(interests?: string[]): string[] {
  if (!Array.isArray(interests)) return [];
  const unique = new Set<string>();
  for (const item of interests) {
    if (typeof item !== 'string') continue;
    const clean = item.trim().slice(0, FIELD_LIMITS.interestItemMax);
    if (clean) unique.add(clean);
    if (unique.size >= FIELD_LIMITS.interestsMaxCount) break;
  }
  return Array.from(unique);
}

export function isGuestModeActive(): boolean {
  if (!hasWindow()) return false;
  try {
    return window.localStorage.getItem(KEYS.active) === 'true';
  } catch {
    return false;
  }
}

export function setGuestModeActive(active: boolean): void {
  if (!hasWindow()) return;
  try {
    if (active) {
      window.localStorage.setItem(KEYS.active, 'true');
    } else {
      window.localStorage.removeItem(KEYS.active);
    }
    emitGuestDataChanged();
  } catch {
    // Ignore storage errors
  }
}

export function getGuestProfile(): GuestProfile | null {
  const parsed = readJson<Partial<GuestProfile> | null>(KEYS.profile, null);
  if (!parsed || typeof parsed !== 'object') return null;

  const fallbackLang: InterfaceLanguage =
    parsed.interfaceLanguage === 'en' || parsed.interfaceLanguage === 'es'
      ? parsed.interfaceLanguage
      : 'pt';
  const fallbackTheme: ThemePreference = parsed.themePreference === 'light' ? 'light' : 'dark';
  const base = createDefaultGuestProfile(fallbackLang, fallbackTheme);

  const displayName =
    typeof parsed.displayName === 'string' && parsed.displayName.trim().length > 0
      ? parsed.displayName.trim().slice(0, FIELD_LIMITS.displayNameMax)
      : base.displayName;

  return {
    isLocalGuest: true,
    displayName,
    username: sanitizeGuestUsername(parsed.username),
    avatarDataUrl: sanitizeGuestAvatar(parsed.avatarDataUrl),
    englishLevel:
      parsed.englishLevel && VALID_LEVELS.has(parsed.englishLevel)
        ? parsed.englishLevel
        : 'A1',
    nativeLanguage:
      typeof parsed.nativeLanguage === 'string' && parsed.nativeLanguage.trim().length > 0
        ? parsed.nativeLanguage.trim().slice(0, FIELD_LIMITS.nativeLanguageMax)
        : base.nativeLanguage,
    interfaceLanguage: fallbackLang,
    themePreference: fallbackTheme,
    bio:
      typeof parsed.bio === 'string' ? parsed.bio.trim().slice(0, FIELD_LIMITS.bioMax) : '',
    interests: sanitizeInterests(parsed.interests),
    hasCustomProfile: Boolean(parsed.hasCustomProfile),
    createdAtMs: typeof parsed.createdAtMs === 'number' ? parsed.createdAtMs : base.createdAtMs,
    updatedAtMs: typeof parsed.updatedAtMs === 'number' ? parsed.updatedAtMs : base.updatedAtMs,
  };
}

export function saveGuestProfile(
  partial: Partial<Omit<GuestProfile, 'isLocalGuest' | 'createdAtMs'>>,
  fallbackLang: InterfaceLanguage = 'pt',
  fallbackTheme: ThemePreference = 'dark',
): GuestProfile {
  const current = getGuestProfile() ?? createDefaultGuestProfile(fallbackLang, fallbackTheme);
  const nextDisplayName =
    typeof partial.displayName === 'string'
      ? partial.displayName.trim().slice(0, FIELD_LIMITS.displayNameMax)
      : current.displayName;

  const next: GuestProfile = {
    isLocalGuest: true,
    displayName: nextDisplayName || current.displayName,
    username:
      partial.username !== undefined
        ? sanitizeGuestUsername(partial.username)
        : current.username,
    avatarDataUrl:
      partial.avatarDataUrl !== undefined
        ? sanitizeGuestAvatar(partial.avatarDataUrl)
        : current.avatarDataUrl,
    englishLevel:
      partial.englishLevel && VALID_LEVELS.has(partial.englishLevel)
        ? partial.englishLevel
        : current.englishLevel,
    nativeLanguage:
      typeof partial.nativeLanguage === 'string' && partial.nativeLanguage.trim()
        ? partial.nativeLanguage.trim().slice(0, FIELD_LIMITS.nativeLanguageMax)
        : current.nativeLanguage,
    interfaceLanguage:
      partial.interfaceLanguage === 'pt' ||
      partial.interfaceLanguage === 'en' ||
      partial.interfaceLanguage === 'es'
        ? partial.interfaceLanguage
        : current.interfaceLanguage,
    themePreference:
      partial.themePreference === 'dark' || partial.themePreference === 'light'
        ? partial.themePreference
        : current.themePreference,
    bio:
      partial.bio !== undefined
        ? partial.bio.trim().slice(0, FIELD_LIMITS.bioMax)
        : current.bio,
    interests:
      partial.interests !== undefined ? sanitizeInterests(partial.interests) : current.interests,
    hasCustomProfile:
      partial.hasCustomProfile !== undefined
        ? Boolean(partial.hasCustomProfile)
        : current.hasCustomProfile,
    createdAtMs: current.createdAtMs,
    updatedAtMs: Date.now(),
  };

  if (!writeJson(KEYS.profile, next)) {
    throw new Error('local_storage_quota');
  }
  emitGuestDataChanged();
  return next;
}

// ───────────────────── Guest Reading Progress ─────────────────────

export function getGuestReadingProgressMap(): Record<string, ReadingProgressRecord> {
  const raw = readJson<Record<string, ReadingProgressRecord>>(KEYS.progress, {});
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  return raw;
}

export function getGuestReadingProgressList(): ReadingProgressRecord[] {
  return Object.values(getGuestReadingProgressMap()).sort(
    (a, b) => (b.lastReadAtMs || 0) - (a.lastReadAtMs || 0),
  );
}

export function saveGuestReadingProgress(params: {
  bookId: string;
  chapterIndex: number;
  chapterTitle: string;
  scrollPercent: number;
  totalChapters: number;
}): ReadingProgressRecord {
  const safeTotal = Math.max(1, Math.min(500, Math.round(params.totalChapters)));
  const safeIdx = Math.max(0, Math.min(safeTotal - 1, Math.round(params.chapterIndex)));
  const safeScroll = Math.max(0, Math.min(100, Math.round(params.scrollPercent)));
  const percentComplete = Math.max(
    0,
    Math.min(100, Math.round(((safeIdx + safeScroll / 100) / safeTotal) * 100)),
  );
  const completed = safeIdx === safeTotal - 1 && safeScroll >= 92;
  const now = Date.now();

  const record: ReadingProgressRecord = {
    progressId: `${GUEST_USER_ID}_${params.bookId}`,
    userId: GUEST_USER_ID,
    bookId: params.bookId,
    chapterIndex: safeIdx,
    chapterTitle: params.chapterTitle.trim().slice(0, 200),
    scrollPercent: safeScroll,
    percentComplete,
    totalChapters: safeTotal,
    completed,
    lastReadAtMs: now,
    updatedAtMs: now,
  };

  const map = getGuestReadingProgressMap();
  map[params.bookId] = record;
  writeJson(KEYS.progress, map);
  emitGuestDataChanged();
  return record;
}

// ───────────────────── Guest Favorites ─────────────────────

export function getGuestFavoriteIds(): Set<string> {
  const list = readJson<string[]>(KEYS.favorites, []);
  if (!Array.isArray(list)) return new Set();
  return new Set(list.filter((id): id is string => typeof id === 'string' && id.length > 0));
}

export function toggleGuestFavorite(bookId: string): boolean {
  const set = getGuestFavoriteIds();
  let isNowFavorite: boolean;
  if (set.has(bookId)) {
    set.delete(bookId);
    isNowFavorite = false;
  } else {
    set.add(bookId);
    isNowFavorite = true;
  }
  writeJson(KEYS.favorites, Array.from(set));
  emitGuestDataChanged();
  return isNowFavorite;
}

// ───────────────────── Guest Vocabulary ─────────────────────

function makeLocalVocabId(normalizedWord: string, bookId: string): string {
  const safeWord =
    normalizedWord
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 48) || 'word';
  const safeBook = bookId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
  return `local_${safeBook}_${safeWord}`;
}

export function getGuestVocabulary(): VocabularyItemRecord[] {
  const list = readJson<VocabularyItemRecord[]>(KEYS.vocabulary, []);
  if (!Array.isArray(list)) return [];
  return list
    .filter((item) => item && typeof item.vocabId === 'string' && typeof item.word === 'string')
    .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
}

export function saveGuestVocabularyItem(params: {
  word: string;
  lemma?: string;
  translation: string;
  targetLanguage: string;
  partOfSpeech: string;
  phonetic?: string;
  audioUrl?: string;
  contextMeaning: string;
  example: string;
  bookId: string;
  bookTitle: string;
  sentence: string;
}): VocabularyItemRecord {
  const normalizedWord =
    normalizeWordKey(params.word) || params.word.trim().toLowerCase().slice(0, 80);
  const vocabId = makeLocalVocabId(normalizedWord, params.bookId);

  const record: VocabularyItemRecord = {
    vocabId,
    userId: GUEST_USER_ID,
    word: params.word.trim().slice(0, 80),
    normalizedWord,
    lemma: params.lemma?.trim().slice(0, 80) || undefined,
    translation: params.translation.trim().slice(0, 200),
    targetLanguage: params.targetLanguage.trim().slice(0, 48) || 'pt-BR',
    partOfSpeech: params.partOfSpeech.trim().slice(0, 64),
    phonetic: params.phonetic?.trim().slice(0, 80) || undefined,
    audioUrl: params.audioUrl?.trim().slice(0, 300) || undefined,
    contextMeaning: params.contextMeaning.trim().slice(0, 500),
    example: params.example.trim().slice(0, 400),
    bookId: params.bookId.trim().slice(0, 64),
    bookTitle: params.bookTitle.trim().slice(0, 160),
    sentence: params.sentence.trim().slice(0, 700),
    createdAtMs: Date.now(),
  };

  const list = getGuestVocabulary().filter((item) => item.vocabId !== vocabId);
  list.unshift(record);
  // Keep local vocabulary bounded to prevent localStorage bloat
  if (!writeJson(KEYS.vocabulary, list.slice(0, 300))) {
    throw new Error('local_storage_quota');
  }
  emitGuestDataChanged();
  return record;
}

export function deleteGuestVocabularyItem(vocabId: string): void {
  const list = getGuestVocabulary().filter((item) => item.vocabId !== vocabId);
  writeJson(KEYS.vocabulary, list);
  emitGuestDataChanged();
}

// ───────────────────── Snapshot / Migration Helpers ─────────────────────

export function getGuestSnapshot(): GuestDataSnapshot {
  return {
    active: isGuestModeActive(),
    profile: getGuestProfile(),
    progressMap: getGuestReadingProgressMap(),
    favoriteIds: Array.from(getGuestFavoriteIds()),
    vocabulary: getGuestVocabulary(),
  };
}

export function hasGuestDataToMigrate(): boolean {
  const snap = getGuestSnapshot();
  if (Object.keys(snap.progressMap).length > 0) return true;
  if (snap.favoriteIds.length > 0) return true;
  if (snap.vocabulary.length > 0) return true;
  if (snap.profile) {
    if (snap.profile.hasCustomProfile) return true;
    if (snap.profile.username) return true;
    if (snap.profile.avatarDataUrl) return true;
    if (snap.profile.bio) return true;
    if (snap.profile.interests.length > 0) return true;
  }
  return false;
}

export function clearGuestData(): void {
  if (!hasWindow()) return;
  try {
    window.localStorage.removeItem(KEYS.active);
    window.localStorage.removeItem(KEYS.profile);
    window.localStorage.removeItem(KEYS.progress);
    window.localStorage.removeItem(KEYS.favorites);
    window.localStorage.removeItem(KEYS.vocabulary);
  } catch {
    // Ignore errors
  }
  emitGuestDataChanged();
}

export function subscribeGuestData(onChange: () => void): () => void {
  if (!hasWindow()) return () => {};
  const handler = () => onChange();
  const storageHandler = (e: StorageEvent) => {
    if (!e.key || e.key.startsWith('zunora_guest_')) {
      onChange();
    }
  };
  window.addEventListener(GUEST_DATA_CHANGED_EVENT, handler);
  window.addEventListener('storage', storageHandler);
  return () => {
    window.removeEventListener(GUEST_DATA_CHANGED_EVENT, handler);
    window.removeEventListener('storage', storageHandler);
  };
}
