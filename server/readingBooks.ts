import { ALLOWED_GUTENBERG_IDS, BOOKS_BY_GUTENBERG_ID } from '../src/data/booksCatalog.ts';
import { parseGutenbergText, type ParsedBook, type ParsedChapter } from './readingParser.ts';

const MAX_CACHED_BOOKS = 14;
const BOOK_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const parsedBookCache = new Map<number, ParsedBook>();

export interface BookChapterSuccessBody {
  ok: true;
  bookId: string;
  gutenbergId: number;
  title: string;
  author: string;
  totalChapters: number;
  totalWords: number;
  chapters: Array<{
    index: number;
    title: string;
    wordCount: number;
  }>;
  chapter: ParsedChapter;
  frontMatter?: ParsedChapter[];
  sourceUrl: string;
}

export interface BookChapterErrorBody {
  ok: false;
  code: 'book_not_found' | 'book_fetch_failed';
  error: string;
}

export interface BookChapterResponse {
  status: number;
  cacheControl?: string;
  body: BookChapterSuccessBody | BookChapterErrorBody;
}

export async function loadParsedBook(
  gutenbergId: number,
  timeoutMs = 15000,
): Promise<ParsedBook> {
  const now = Date.now();
  const cached = parsedBookCache.get(gutenbergId);
  if (cached && now - cached.fetchedAt < BOOK_CACHE_TTL_MS) {
    // Refresh LRU order
    parsedBookCache.delete(gutenbergId);
    parsedBookCache.set(gutenbergId, cached);
    return cached;
  }

  const urls = [
    `https://www.gutenberg.org/cache/epub/${gutenbergId}/pg${gutenbergId}.txt`,
    `https://www.gutenberg.org/files/${gutenbergId}/${gutenbergId}-0.txt`,
  ];

  let rawText = '';
  let lastError = 'Book unavailable';
  for (const url of urls) {
    try {
      const response = await fetch(url, {
        headers: { 'User-Agent': 'ZunoraReadingLibrary/1.0' },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) {
        lastError = `HTTP ${response.status}`;
        continue;
      }
      const text = await response.text();
      if (text.length > 400) {
        rawText = text;
        break;
      }
    } catch (err: unknown) {
      lastError = err instanceof Error ? err.message : 'Fetch error';
    }
  }

  if (!rawText) {
    throw new Error(`Unable to fetch Gutenberg #${gutenbergId}: ${lastError}`);
  }

  const parsed = parseGutenbergText(gutenbergId, rawText);
  if (parsed.chapters.length === 0) {
    throw new Error(`Parsed book #${gutenbergId} has no readable chapters`);
  }

  parsedBookCache.set(gutenbergId, parsed);
  while (parsedBookCache.size > MAX_CACHED_BOOKS) {
    const oldestKey = parsedBookCache.keys().next().value;
    if (oldestKey === undefined) break;
    parsedBookCache.delete(oldestKey);
  }

  return parsed;
}

export async function getBookChapterResponse(
  rawId: unknown,
  requestedChapterRaw: unknown,
  options?: { timeoutMs?: number; cacheControl?: string },
): Promise<BookChapterResponse> {
  const gutenbergId = Number(rawId);
  if (!Number.isInteger(gutenbergId) || !ALLOWED_GUTENBERG_IDS.has(gutenbergId)) {
    return {
      status: 404,
      body: {
        ok: false,
        code: 'book_not_found',
        error: 'Livro não encontrado no catálogo verificado da Zunora.',
      },
    };
  }

  const meta = BOOKS_BY_GUTENBERG_ID.get(gutenbergId);
  if (!meta) {
    return {
      status: 404,
      body: {
        ok: false,
        code: 'book_not_found',
        error: 'Livro não encontrado no catálogo.',
      },
    };
  }

  const requestedChapter =
    typeof requestedChapterRaw === 'string' && /^\d+$/.test(requestedChapterRaw)
      ? Number(requestedChapterRaw)
      : 0;

  try {
    const book = await loadParsedBook(gutenbergId, options?.timeoutMs ?? 15000);
    const safeIdx = Math.min(Math.max(requestedChapter, 0), book.chapters.length - 1);
    const chapter = book.chapters[safeIdx];

    return {
      status: 200,
      cacheControl: options?.cacheControl ?? 'public, max-age=1800',
      body: {
        ok: true,
        bookId: meta.id,
        gutenbergId: meta.gutenbergId,
        title: meta.title,
        author: meta.author,
        totalChapters: book.chapters.length,
        totalWords: book.totalWords,
        chapters: book.chapters.map((c) => ({
          index: c.index,
          title: c.title,
          wordCount: c.wordCount,
        })),
        chapter,
        ...(book.frontMatter.length > 0 ? { frontMatter: book.frontMatter } : {}),
        sourceUrl: meta.license.sourceUrl,
      },
    };
  } catch {
    return {
      status: 502,
      body: {
        ok: false,
        code: 'book_fetch_failed',
        error:
          'Não foi possível carregar o texto do livro no servidor de domínio público agora. Tente novamente.',
      },
    };
  }
}
