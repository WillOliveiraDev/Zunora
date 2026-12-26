import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from './config.ts';
import { handleFirestoreError, OperationType } from './errors.ts';
import { ReadingProgressRecord, VocabularyItemRecord } from '../types/reading.ts';

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  return Date.now();
}

function makeVocabDocId(userId: string, normalizedWord: string, bookId: string): string {
  const safeWord = normalizedWord
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48) || 'word';
  const safeBook = bookId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24);
  return `${userId}_${safeBook}_${safeWord}`;
}

export function normalizeWordKey(word: string): string {
  return word.trim().toLowerCase().replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, '').slice(0, 80);
}

// ───────────────────── Reading Progress ─────────────────────

export function subscribeReadingProgress(
  userId: string,
  onData: (items: ReadingProgressRecord[]) => void,
  onError?: (err: unknown) => void,
): () => void {
  const q = query(collection(db, 'readingProgress'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: ReadingProgressRecord[] = [];
      snapshot.forEach((d) => {
        const data = d.data();
        items.push({
          progressId: String(data.progressId || d.id),
          userId: String(data.userId || userId),
          bookId: String(data.bookId || ''),
          chapterIndex: Number(data.chapterIndex) || 0,
          chapterTitle: String(data.chapterTitle || ''),
          scrollPercent: Number(data.scrollPercent) || 0,
          percentComplete: Number(data.percentComplete) || 0,
          totalChapters: Math.max(1, Number(data.totalChapters) || 1),
          completed: Boolean(data.completed),
          lastReadAtMs: toMillis(data.lastReadAt),
          updatedAtMs: toMillis(data.updatedAt),
        });
      });
      items.sort((a, b) => b.lastReadAtMs - a.lastReadAtMs);
      onData(items);
    },
    (err) => {
      console.error('subscribeReadingProgress error', err);
      onError?.(err);
    },
  );
}

export async function saveReadingProgress(params: {
  userId: string;
  bookId: string;
  chapterIndex: number;
  chapterTitle: string;
  scrollPercent: number;
  totalChapters: number;
}): Promise<void> {
  const safeTotal = Math.max(1, Math.min(500, Math.round(params.totalChapters)));
  const safeIdx = Math.max(0, Math.min(safeTotal - 1, Math.round(params.chapterIndex)));
  const safeScroll = Math.max(0, Math.min(100, Math.round(params.scrollPercent)));
  const percentComplete = Math.max(
    0,
    Math.min(100, Math.round(((safeIdx + safeScroll / 100) / safeTotal) * 100)),
  );
  const completed = safeIdx === safeTotal - 1 && safeScroll >= 92;

  const progressId = `${params.userId}_${params.bookId}`;
  const ref = doc(db, 'readingProgress', progressId);
  const path = `readingProgress/${progressId}`;
  const titleTrim = params.chapterTitle.trim().slice(0, 200);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        chapterIndex: safeIdx,
        chapterTitle: titleTrim,
        scrollPercent: safeScroll,
        percentComplete,
        totalChapters: safeTotal,
        completed,
        lastReadAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        progressId,
        userId: params.userId,
        bookId: params.bookId,
        chapterIndex: safeIdx,
        chapterTitle: titleTrim,
        scrollPercent: safeScroll,
        percentComplete,
        totalChapters: safeTotal,
        completed,
        lastReadAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ───────────────────── Favorites ─────────────────────

export function subscribeReadingFavorites(
  userId: string,
  onData: (bookIds: Set<string>) => void,
  onError?: (err: unknown) => void,
): () => void {
  const q = query(collection(db, 'readingFavorites'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const ids = new Set<string>();
      snapshot.forEach((d) => {
        const data = d.data();
        if (typeof data.bookId === 'string' && data.bookId) {
          ids.add(data.bookId);
        }
      });
      onData(ids);
    },
    (err) => {
      console.error('subscribeReadingFavorites error', err);
      onError?.(err);
    },
  );
}

export async function toggleReadingFavorite(
  userId: string,
  bookId: string,
  currentlyFavorite: boolean,
): Promise<void> {
  const favoriteId = `${userId}_${bookId}`;
  const ref = doc(db, 'readingFavorites', favoriteId);
  const path = `readingFavorites/${favoriteId}`;
  try {
    if (currentlyFavorite) {
      await deleteDoc(ref);
    } else {
      await setDoc(ref, {
        favoriteId,
        userId,
        bookId,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ───────────────────── Personal Vocabulary ─────────────────────

export function subscribeVocabulary(
  userId: string,
  onData: (items: VocabularyItemRecord[]) => void,
  onError?: (err: unknown) => void,
): () => void {
  const q = query(collection(db, 'userVocabulary'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: VocabularyItemRecord[] = [];
      snapshot.forEach((d) => {
        const data = d.data();
        items.push({
          vocabId: String(data.vocabId || d.id),
          userId: String(data.userId || userId),
          word: String(data.word || ''),
          normalizedWord: String(data.normalizedWord || ''),
          lemma: typeof data.lemma === 'string' ? data.lemma : undefined,
          translation: String(data.translation || ''),
          targetLanguage: String(data.targetLanguage || ''),
          partOfSpeech: String(data.partOfSpeech || ''),
          phonetic: typeof data.phonetic === 'string' ? data.phonetic : undefined,
          audioUrl: typeof data.audioUrl === 'string' ? data.audioUrl : undefined,
          contextMeaning: String(data.contextMeaning || ''),
          example: String(data.example || ''),
          bookId: String(data.bookId || ''),
          bookTitle: String(data.bookTitle || ''),
          sentence: String(data.sentence || ''),
          createdAtMs: toMillis(data.createdAt),
        });
      });
      items.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onData(items);
    },
    (err) => {
      console.error('subscribeVocabulary error', err);
      onError?.(err);
    },
  );
}

export async function saveVocabularyItem(params: {
  userId: string;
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
}): Promise<string> {
  const normalizedWord = normalizeWordKey(params.word) || params.word.trim().toLowerCase().slice(0, 80);
  const vocabId = makeVocabDocId(params.userId, normalizedWord, params.bookId);
  const ref = doc(db, 'userVocabulary', vocabId);
  const path = `userVocabulary/${vocabId}`;

  const payload: Record<string, unknown> = {
    vocabId,
    userId: params.userId,
    word: params.word.trim().slice(0, 80),
    normalizedWord,
    translation: params.translation.trim().slice(0, 200),
    targetLanguage: params.targetLanguage.trim().slice(0, 48) || 'Portuguese',
    partOfSpeech: params.partOfSpeech.trim().slice(0, 64),
    contextMeaning: params.contextMeaning.trim().slice(0, 500),
    example: params.example.trim().slice(0, 400),
    bookId: params.bookId.trim().slice(0, 64),
    bookTitle: params.bookTitle.trim().slice(0, 160),
    sentence: params.sentence.trim().slice(0, 700),
    createdAt: serverTimestamp(),
  };

  if (params.lemma && params.lemma.trim()) {
    payload.lemma = params.lemma.trim().slice(0, 80);
  }
  if (params.phonetic && params.phonetic.trim()) {
    payload.phonetic = params.phonetic.trim().slice(0, 80);
  }
  if (params.audioUrl && params.audioUrl.trim().startsWith('https://')) {
    payload.audioUrl = params.audioUrl.trim().slice(0, 512);
  }

  if (!String(payload.translation || '').trim()) {
    throw new Error('Tradução inválida para salvar no vocabulário.');
  }

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return vocabId;
    }
    await setDoc(ref, payload);
    return vocabId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteVocabularyItem(vocabId: string): Promise<void> {
  const ref = doc(db, 'userVocabulary', vocabId);
  try {
    await deleteDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `userVocabulary/${vocabId}`);
  }
}
