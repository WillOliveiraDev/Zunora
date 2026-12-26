import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Heart,
  Info,
  List,
  Loader2,
  Moon,
  RotateCw,
  SlidersHorizontal,
  Sun,
  Type,
  X,
} from 'lucide-react';
import {
  BookMetadata,
  BookPayload,
  ReadingProgressRecord,
  VocabularyItemRecord,
  WordTranslationResult,
} from '../../types/reading.ts';
import {
  fetchBookChapter,
  getCachedWordTranslation,
  translateWordInContext,
} from '../../services/readingApi.ts';
import {
  deleteVocabularyItem,
  normalizeWordKey,
  saveReadingProgress,
  saveVocabularyItem,
} from '../../firebase/readingService.ts';
import {
  deleteGuestVocabularyItem,
  saveGuestReadingProgress,
  saveGuestVocabularyItem,
} from '../../utils/guestStorage.ts';
import { BookCover } from './BookCover.tsx';
import { BookLicenseModal } from './BookLicenseModal.tsx';
import { AnchorRect, WordTranslatorPopover } from './WordTranslatorPopover.tsx';
import { getLanguageDisplayLabel, isSameLanguage } from '../../utils/languages.ts';

interface BookReaderProps {
  book: BookMetadata;
  userId: string;
  isGuest?: boolean;
  targetLanguage: string;
  language: 'pt' | 'en' | 'es';
  initialProgress?: ReadingProgressRecord;
  isFavorite: boolean;
  vocabularyItems: VocabularyItemRecord[];
  onToggleFavorite: (book: BookMetadata) => void;
  onClose: () => void;
}

type ReaderTheme = 'dark' | 'light' | 'sepia';

const LABELS = {
  pt: {
    back: 'Biblioteca',
    chapters: 'Capítulos',
    prevChapter: 'Anterior',
    nextChapter: 'Próximo',
    loadingBook: 'Carregando capítulo do livro...',
    tapHint: 'Clique em qualquer palavra para traduzir no contexto.',
    retry: 'Tentar novamente',
    endOfBook: 'Você chegou ao fim deste livro.',
    sourceInfo: 'Fonte e direitos',
    spacingNormal: 'Normal',
    spacingRelaxed: 'Amplo',
    fontSize: 'Tamanho da fonte',
    theme: 'Tema de leitura',
    words: 'palavras',
    chapterLabel: 'Capítulo',
    readingSettings: 'Ajustes de leitura',
    themeLight: 'Claro',
    themeSepia: 'Sépia',
    themeDark: 'Escuro',
    spacingLabel: 'Espaçamento',
    favorite: 'Favoritar',
    favorited: 'Favorito',
  },
  en: {
    back: 'Library',
    chapters: 'Chapters',
    prevChapter: 'Previous',
    nextChapter: 'Next',
    loadingBook: 'Loading book chapter...',
    tapHint: 'Click any word to translate it in context.',
    retry: 'Try again',
    endOfBook: 'You have reached the end of this book.',
    sourceInfo: 'Source & rights',
    spacingNormal: 'Normal',
    spacingRelaxed: 'Relaxed',
    fontSize: 'Font size',
    theme: 'Reader theme',
    words: 'words',
    chapterLabel: 'Chapter',
    readingSettings: 'Reading settings',
    themeLight: 'Light',
    themeSepia: 'Sepia',
    themeDark: 'Dark',
    spacingLabel: 'Line spacing',
    favorite: 'Favorite',
    favorited: 'Favorited',
  },
  es: {
    back: 'Biblioteca',
    chapters: 'Capítulos',
    prevChapter: 'Anterior',
    nextChapter: 'Siguiente',
    loadingBook: 'Cargando capítulo del libro...',
    tapHint: 'Pulsa cualquier palabra para traducirla en contexto.',
    retry: 'Reintentar',
    endOfBook: 'Has llegado al final de este libro.',
    sourceInfo: 'Fuente y derechos',
    spacingNormal: 'Normal',
    spacingRelaxed: 'Amplio',
    fontSize: 'Tamaño de fuente',
    theme: 'Tema de lectura',
    words: 'palabras',
    chapterLabel: 'Capítulo',
    readingSettings: 'Ajustes de lectura',
    themeLight: 'Claro',
    themeSepia: 'Sepia',
    themeDark: 'Oscuro',
    spacingLabel: 'Interlineado',
    favorite: 'Favorito',
    favorited: 'En favoritos',
  },
};

function extractSentence(paragraph: string, wordStartIndex: number): string {
  const safeStart = Math.max(0, Math.min(wordStartIndex, paragraph.length));
  let left = safeStart;
  while (left > 0) {
    const ch = paragraph[left - 1];
    if ((ch === '.' || ch === '!' || ch === '?') && (paragraph[left] === ' ' || left === safeStart)) {
      break;
    }
    left--;
  }
  let right = safeStart;
  while (right < paragraph.length) {
    const ch = paragraph[right];
    if (ch === '.' || ch === '!' || ch === '?') {
      right++;
      break;
    }
    right++;
  }
  let sentence = paragraph.slice(left, right).trim();
  if (sentence.length > 420) {
    const sliceStart = Math.max(0, safeStart - 160);
    sentence = paragraph.slice(sliceStart, sliceStart + 360).trim();
  }
  return sentence || paragraph.slice(0, 320);
}

interface WordToken {
  text: string;
  isWord: boolean;
  startIndex: number;
}

function tokenizeParagraph(paragraph: string): WordToken[] {
  const tokens: WordToken[] = [];
  const re = /([A-Za-z]+(?:['’][A-Za-z]+)*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(paragraph)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({
        text: paragraph.slice(lastIndex, match.index),
        isWord: false,
        startIndex: lastIndex,
      });
    }
    tokens.push({
      text: match[0],
      isWord: true,
      startIndex: match.index,
    });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < paragraph.length) {
    tokens.push({
      text: paragraph.slice(lastIndex),
      isWord: false,
      startIndex: lastIndex,
    });
  }
  return tokens;
}

interface ChapterParagraphsProps {
  paragraphs: string[];
  selectedKey: string | null;
  activeWordHighlight: string;
  fontSize: number;
  relaxedSpacing: boolean;
  onWordSelect: (
    word: string,
    paragraph: string,
    wordStartIndex: number,
    tokenKey: string,
    rect: AnchorRect,
  ) => void;
}

const ChapterParagraphs = React.memo(function ChapterParagraphs({
  paragraphs,
  selectedKey,
  activeWordHighlight,
  fontSize,
  relaxedSpacing,
  onWordSelect,
}: ChapterParagraphsProps) {
  const tokenizedList = useMemo(
    () => paragraphs.map((p) => tokenizeParagraph(p)),
    [paragraphs],
  );

  // Single delegated click handler — zero per-word event listener closures
  const handleArticleClick = (e: React.MouseEvent<HTMLElement>) => {
    // Do not open translator while the user is dragging to select text
    const sel = window.getSelection();
    if (sel && sel.toString().trim().length > 0) return;

    const target = e.target as HTMLElement | null;
    if (!target) return;
    const wordEl = target.closest('[data-w]') as HTMLElement | null;
    if (!wordEl) return;

    const pIdx = Number(wordEl.dataset.p);
    const startIndex = Number(wordEl.dataset.i);
    const tokenKey = wordEl.dataset.k || '';
    const wordText = wordEl.textContent || '';
    if (!Number.isInteger(pIdx) || pIdx < 0 || pIdx >= paragraphs.length) return;

    const rect = wordEl.getBoundingClientRect();
    onWordSelect(wordText, paragraphs[pIdx], Number.isFinite(startIndex) ? startIndex : 0, tokenKey, {
      top: rect.top,
      bottom: rect.bottom,
      left: rect.left,
      right: rect.right,
      width: rect.width,
    });
  };

  return (
    <article
      onClick={handleArticleClick}
      className="space-y-5"
      style={{
        fontSize: `${fontSize}px`,
        lineHeight: relaxedSpacing ? 1.85 : 1.55,
        fontFamily: 'Georgia, Cambria, "Times New Roman", serif',
      }}
    >
      {paragraphs.map((paragraph, pIdx) => {
        const tokens = tokenizedList[pIdx];
        return (
          <p key={pIdx} className="text-left">
            {tokens.map((tok, tIdx) => {
              if (!tok.isWord) {
                return <React.Fragment key={tIdx}>{tok.text}</React.Fragment>;
              }
              const key = `${pIdx}-${tIdx}`;
              const isSelected = selectedKey === key;
              return (
                <span
                  key={tIdx}
                  data-w="1"
                  data-p={pIdx}
                  data-i={tok.startIndex}
                  data-k={key}
                  className={`cursor-pointer rounded-[3px] transition-colors ${
                    isSelected
                      ? activeWordHighlight
                      : 'hover:bg-[#426BFF]/15 active:bg-[#426BFF]/25'
                  }`}
                >
                  {tok.text}
                </span>
              );
            })}
          </p>
        );
      })}
    </article>
  );
});

export const BookReader: React.FC<BookReaderProps> = ({
  book,
  userId,
  isGuest = false,
  targetLanguage,
  language,
  initialProgress,
  isFavorite,
  vocabularyItems,
  onToggleFavorite,
  onClose,
}) => {
  const t = LABELS[language];

  // Snapshot initial progress once per mounted book so live Firestore snapshots
  // never re-trigger chapter loading, flicker, or scroll resets.
  const initialProgressRef = useRef<ReadingProgressRecord | undefined>(initialProgress);
  const [chapterIndex, setChapterIndex] = useState<number>(initialProgress?.chapterIndex ?? 0);
  const [bookData, setBookData] = useState<BookPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [licenseOpen, setLicenseOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);

  // Persisted lightweight reader preferences in localStorage
  const [fontSize, setFontSize] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('zunora_reader_font_size'));
      return saved >= 15 && saved <= 26 ? saved : 19;
    } catch {
      return 19;
    }
  });
  const [relaxedSpacing, setRelaxedSpacing] = useState<boolean>(() => {
    try {
      return localStorage.getItem('zunora_reader_spacing') !== 'normal';
    } catch {
      return true;
    }
  });
  const [readerTheme, setReaderTheme] = useState<ReaderTheme>(() => {
    try {
      const saved = localStorage.getItem('zunora_reader_theme');
      return saved === 'light' || saved === 'sepia' || saved === 'dark' ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });

  // Scroll & progress tracking
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [scrollPercent, setScrollPercent] = useState<number>(
    initialProgress?.scrollPercent ?? 0,
  );
  const restoredScrollRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);
  const rafScrollRef = useRef<number | null>(null);
  const lastSavedKeyRef = useRef<string>(
    initialProgress
      ? `${initialProgress.chapterIndex}:${initialProgress.scrollPercent}:${initialProgress.totalChapters}`
      : '',
  );
  const latestProgressRef = useRef({
    chapterIndex,
    chapterTitle: initialProgress?.chapterTitle || '',
    scrollPercent: initialProgress?.scrollPercent ?? 0,
    totalChapters: initialProgress?.totalChapters ?? 0,
  });

  // Word translator state
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [selectedSentence, setSelectedSentence] = useState<string>('');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [anchorRect, setAnchorRect] = useState<AnchorRect | null>(null);
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [translationResult, setTranslationResult] = useState<WordTranslationResult | null>(null);
  const [savingVocab, setSavingVocab] = useState(false);
  const translationReqIdRef = useRef(0);
  const translationAbortRef = useRef<AbortController | null>(null);

  const savedWordMap = useMemo(() => {
    const m = new Map<string, VocabularyItemRecord>();
    for (const item of vocabularyItems) {
      if (item.bookId === book.id) {
        m.set(item.normalizedWord.toLowerCase(), item);
      }
    }
    return m;
  }, [vocabularyItems, book.id]);

  // Save preferences
  useEffect(() => {
    try {
      localStorage.setItem('zunora_reader_font_size', String(fontSize));
      localStorage.setItem('zunora_reader_spacing', relaxedSpacing ? 'relaxed' : 'normal');
      localStorage.setItem('zunora_reader_theme', readerTheme);
    } catch {
      // Ignore storage quota errors
    }
  }, [fontSize, relaxedSpacing, readerTheme]);

  // Lock background page scroll cleanly on iOS Safari, Android Chrome, and desktop
  useEffect(() => {
    const scrollY = window.scrollY;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevHtmlOverscroll = document.documentElement.style.overscrollBehavior;
    const prevBody = {
      overflow: document.body.style.overflow,
      position: document.body.style.position,
      top: document.body.style.top,
      left: document.body.style.left,
      right: document.body.style.right,
      width: document.body.style.width,
    };

    document.documentElement.style.overflow = 'hidden';
    document.documentElement.style.overscrollBehavior = 'none';
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.documentElement.style.overscrollBehavior = prevHtmlOverscroll;
      document.body.style.overflow = prevBody.overflow;
      document.body.style.position = prevBody.position;
      document.body.style.top = prevBody.top;
      document.body.style.left = prevBody.left;
      document.body.style.right = prevBody.right;
      document.body.style.width = prevBody.width;
      window.scrollTo(0, scrollY);
    };
  }, []);

  const flushProgress = useCallback(() => {
    const p = latestProgressRef.current;
    if (!p.totalChapters) return;
    const key = `${p.chapterIndex}:${p.scrollPercent}:${p.totalChapters}`;
    if (key === lastSavedKeyRef.current) return;
    lastSavedKeyRef.current = key;
    if (isGuest) {
      saveGuestReadingProgress({
        bookId: book.id,
        chapterIndex: p.chapterIndex,
        chapterTitle: p.chapterTitle,
        scrollPercent: p.scrollPercent,
        totalChapters: p.totalChapters,
      });
      return;
    }
    void saveReadingProgress({
      userId,
      bookId: book.id,
      chapterIndex: p.chapterIndex,
      chapterTitle: p.chapterTitle,
      scrollPercent: p.scrollPercent,
      totalChapters: p.totalChapters,
    }).catch(() => {
      // Allow retry on next scroll/close if save failed
      if (lastSavedKeyRef.current === key) {
        lastSavedKeyRef.current = '';
      }
    });
  }, [book.id, isGuest, userId]);

  // Load chapter progressively (strictly when book/chapter/retry changes — NOT on progress updates)
  useEffect(() => {
    let active = true;
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const savedInit = initialProgressRef.current;
    translationAbortRef.current?.abort();
    translationAbortRef.current = null;
    translationReqIdRef.current += 1;
    setLoading(true);
    setError(null);
    setSelectedWord(null);
    setSelectedKey(null);
    setTranslationResult(null);
    setTranslating(false);
    setTranslateError(null);

    fetchBookChapter(book.gutenbergId, chapterIndex)
      .then((data) => {
        if (!active) return;

        const shouldRestoreScroll =
          !restoredScrollRef.current &&
          savedInit !== undefined &&
          savedInit.chapterIndex === data.chapter.index &&
          savedInit.scrollPercent > 2;
        const targetScrollPct = shouldRestoreScroll ? savedInit.scrollPercent : 0;

        setBookData(data);
        latestProgressRef.current = {
          chapterIndex: data.chapter.index,
          chapterTitle: data.chapter.title,
          scrollPercent: targetScrollPct,
          totalChapters: data.totalChapters,
        };
        setScrollPercent(targetScrollPct);
        setLoading(false);

        // Scroll to saved position once on initial open, else top of chapter
        requestAnimationFrame(() => {
          const el = scrollContainerRef.current;
          if (!el) return;
          if (shouldRestoreScroll) {
            const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
            el.scrollTop = Math.round((savedInit.scrollPercent / 100) * maxScroll);
          } else {
            el.scrollTop = 0;
          }
          restoredScrollRef.current = true;
        });

        // Save initial progress only if not already matching Firestore snapshot
        flushProgress();
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar este capítulo agora.',
        );
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [book.gutenbergId, chapterIndex, reloadTick, flushProgress]);

  useEffect(() => {
    return () => {
      translationAbortRef.current?.abort();
      translationAbortRef.current = null;
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }
      if (rafScrollRef.current) {
        window.cancelAnimationFrame(rafScrollRef.current);
      }
      flushProgress();
    };
  }, [flushProgress]);

  const handleScroll = useCallback(() => {
    if (rafScrollRef.current !== null) return;
    rafScrollRef.current = window.requestAnimationFrame(() => {
      rafScrollRef.current = null;
      const el = scrollContainerRef.current;
      if (!el) return;
      const maxScroll = el.scrollHeight - el.clientHeight;
      const pct =
        maxScroll <= 0
          ? 100
          : Math.min(100, Math.max(0, Math.round((el.scrollTop / maxScroll) * 100)));

      if (pct !== latestProgressRef.current.scrollPercent) {
        latestProgressRef.current = {
          ...latestProgressRef.current,
          scrollPercent: pct,
        };
        setScrollPercent((prev) => (prev === pct ? prev : pct));

        if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = window.setTimeout(flushProgress, 2000);
      }
    });
  }, [flushProgress]);

  const runWordTranslation = useCallback(
    async (word: string, sentence: string) => {
      translationAbortRef.current?.abort();
      const reqId = ++translationReqIdRef.current;
      const payload = {
        word,
        sentence,
        bookTitle: book.title,
        targetLanguage,
        uiLanguage: language,
      };

      // Synchronous cache hit — instant display with zero loading spinner flicker
      const cached = getCachedWordTranslation(payload);
      if (cached) {
        translationAbortRef.current = null;
        setTranslateError(null);
        setSaveError(null);
        setTranslating(false);
        setTranslationResult(cached);
        return;
      }

      const controller = new AbortController();
      translationAbortRef.current = controller;
      setTranslating(true);
      setTranslateError(null);
      setSaveError(null);
      setTranslationResult(null);
      try {
        const res = await translateWordInContext(payload, controller.signal);
        if (translationReqIdRef.current !== reqId) return;
        setTranslationResult(res);
      } catch (err: unknown) {
        if (err instanceof Error && err.name === 'AbortError') return;
        if (translationReqIdRef.current !== reqId) return;
        setTranslateError(
          err instanceof Error
            ? err.message
            : 'Erro ao traduzir a palavra. Tente novamente.',
        );
      } finally {
        if (translationReqIdRef.current === reqId) {
          translationAbortRef.current = null;
          setTranslating(false);
        }
      }
    },
    [book.title, targetLanguage, language],
  );

  const handleClosePopover = useCallback(() => {
    translationAbortRef.current?.abort();
    translationAbortRef.current = null;
    translationReqIdRef.current += 1;
    setSelectedWord(null);
    setSelectedKey(null);
    setAnchorRect(null);
    setTranslationResult(null);
    setTranslating(false);
    setTranslateError(null);
    setSaveError(null);
  }, []);

  // Allow exiting reading or dismissing overlays smoothly with Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (licenseOpen) {
        setLicenseOpen(false);
      } else if (drawerOpen) {
        setDrawerOpen(false);
      } else if (controlsOpen) {
        setControlsOpen(false);
      } else if (selectedWord) {
        handleClosePopover();
      } else {
        flushProgress();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [controlsOpen, drawerOpen, flushProgress, handleClosePopover, licenseOpen, onClose, selectedWord]);

  const handleRetryPopover = useCallback(() => {
    if (selectedWord) {
      void runWordTranslation(selectedWord, selectedSentence);
    }
  }, [selectedWord, selectedSentence, runWordTranslation]);

  const handleWordSelect = useCallback(
    (
      word: string,
      paragraph: string,
      wordStartIndex: number,
      tokenKey: string,
      rect: AnchorRect,
    ) => {
      const cleanWord = word.replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
      if (!cleanWord) return;
      const sentence = extractSentence(paragraph, wordStartIndex);
      setControlsOpen(false);
      setSelectedWord(cleanWord);
      setSelectedSentence(sentence);
      setSelectedKey(tokenKey);
      setAnchorRect(rect);
      void runWordTranslation(cleanWord, sentence);
    },
    [runWordTranslation],
  );

  const handleSaveVocabulary = useCallback(async (result: WordTranslationResult) => {
    if (savingVocab) return;
    setSavingVocab(true);
    setSaveError(null);
    try {
      const payload = {
        word: result.word,
        lemma: result.lemma,
        translation: result.translation,
        targetLanguage: result.targetLanguage,
        partOfSpeech: result.partOfSpeech,
        phonetic: result.phonetic,
        audioUrl: result.audioUrl,
        contextMeaning: result.contextMeaning,
        example: result.example,
        bookId: book.id,
        bookTitle: book.title,
        sentence: selectedSentence,
      };
      if (isGuest) {
        saveGuestVocabularyItem(payload);
      } else {
        await saveVocabularyItem({ userId, ...payload });
      }
    } catch (err: unknown) {
      setSaveError(
        err instanceof Error && err.message.includes('permission')
          ? 'Sem permissão para salvar no vocabulário. Confirme que seu e-mail está verificado.'
          : 'Não foi possível salvar esta palavra agora. Tente novamente.',
      );
    } finally {
      setSavingVocab(false);
    }
  }, [savingVocab, isGuest, userId, book.id, book.title, selectedSentence]);

  const currentSavedItem = selectedWord
    ? savedWordMap.get(normalizeWordKey(selectedWord))
    : undefined;

  const savedOtherLanguageNote = useMemo(() => {
    if (!currentSavedItem) return null;
    if (isSameLanguage(currentSavedItem.targetLanguage, targetLanguage)) return null;
    return {
      languageLabel: getLanguageDisplayLabel(currentSavedItem.targetLanguage),
      translation: currentSavedItem.translation,
    };
  }, [currentSavedItem, targetLanguage]);

  // If user changes preferred language while a word popup is open, re-translate immediately
  useEffect(() => {
    if (!selectedWord || !translationResult) return;
    if (isSameLanguage(translationResult.targetLanguage, targetLanguage)) return;
    void runWordTranslation(selectedWord, selectedSentence);
  }, [targetLanguage, selectedWord, selectedSentence, translationResult, runWordTranslation]);

  const handleRemoveVocabulary = useCallback(async () => {
    if (!currentSavedItem || savingVocab) return;
    setSavingVocab(true);
    setSaveError(null);
    try {
      if (isGuest) {
        deleteGuestVocabularyItem(currentSavedItem.vocabId);
      } else {
        await deleteVocabularyItem(currentSavedItem.vocabId);
      }
    } catch {
      setSaveError('Não foi possível remover esta palavra agora. Tente novamente.');
    } finally {
      setSavingVocab(false);
    }
  }, [currentSavedItem, isGuest, savingVocab]);

  const totalChapters = bookData?.totalChapters ?? 1;
  const overallPercent = Math.min(
    100,
    Math.round(((chapterIndex + scrollPercent / 100) / totalChapters) * 100),
  );

  const bgClass =
    readerTheme === 'light'
      ? 'bg-[#fafafa] text-slate-900'
      : readerTheme === 'sepia'
        ? 'bg-[#f4ecd8] text-[#3a2f22]'
        : 'bg-[#0b0f1c] text-slate-100';

  const barClass =
    readerTheme === 'light'
      ? 'bg-white/95 border-slate-200 text-slate-800'
      : readerTheme === 'sepia'
        ? 'bg-[#efe4ca]/95 border-[#dcccae] text-[#3a2f22]'
        : 'bg-[#0e1425]/95 border-white/10 text-slate-100';

  const mutedClass =
    readerTheme === 'light'
      ? 'text-slate-500'
      : readerTheme === 'sepia'
        ? 'text-[#7a664a]'
        : 'text-slate-400';

  const activeWordHighlight =
    readerTheme === 'light'
      ? 'bg-blue-500/20 text-blue-700 rounded px-0.5'
      : readerTheme === 'sepia'
        ? 'bg-amber-600/20 text-amber-900 rounded px-0.5'
        : 'bg-blue-500/25 text-blue-200 rounded px-0.5';

  const isCurrentWordSaved = Boolean(currentSavedItem);

  const readerContent = (
    <div
      className={`fixed inset-0 z-[100] flex reader-fullscreen w-full flex-col overflow-hidden ${bgClass}`}
      role="dialog"
      aria-modal="true"
      aria-label={book.title}
    >
      {/* Top Reader Toolbar (safe-area aware, ultra-compact on mobile) */}
      <header className={`shrink-0 border-b backdrop-blur-md pt-[env(safe-area-inset-top)] ${barClass}`}>
        <div className="mx-auto flex h-[50px] sm:h-auto sm:min-h-[52px] max-w-5xl items-center justify-between gap-2 pl-[max(0.375rem,env(safe-area-inset-left))] pr-[max(0.375rem,env(safe-area-inset-right))] sm:px-5 sm:py-2.5">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <button
              type="button"
              onClick={() => {
                flushProgress();
                onClose();
              }}
              className="inline-flex h-[42px] w-[42px] sm:h-auto sm:w-auto items-center justify-center gap-1 rounded-xl sm:px-2 sm:py-1.5 text-xs font-medium hover:bg-current/10 active:bg-current/15 transition-colors shrink-0 cursor-pointer"
              aria-label={t.back}
            >
              <ArrowLeft className="h-5 w-5 sm:h-4 sm:w-4" />
              <span className="hidden sm:inline">{t.back}</span>
            </button>

            <div className="min-w-0">
              <h1 className="truncate text-[13px] sm:text-sm font-semibold leading-tight">
                {book.title}
              </h1>
              <p className={`truncate text-[11px] leading-tight ${mutedClass}`}>
                {bookData && bookData.totalChapters > 1
                  ? `${t.chapterLabel} ${chapterIndex + 1}/${bookData.totalChapters} · ${book.level}`
                  : `${book.author} · ${book.level}`}
              </p>
            </div>
          </div>

          {/* Mobile compact controls trigger + chapters */}
          <div className="flex sm:hidden items-center gap-0.5 shrink-0">
            {bookData && bookData.totalChapters > 1 && (
              <button
                type="button"
                onClick={() => {
                  setControlsOpen(false);
                  setDrawerOpen(true);
                }}
                className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl hover:bg-current/10 active:bg-current/15 transition-colors cursor-pointer"
                aria-label={t.chapters}
                title={t.chapters}
              >
                <List className="h-[19px] w-[19px]" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setControlsOpen((v) => !v)}
              className={`inline-flex h-[42px] w-[42px] items-center justify-center rounded-xl transition-colors cursor-pointer ${
                controlsOpen ? 'bg-current/15' : 'hover:bg-current/10 active:bg-current/15'
              }`}
              aria-label={t.readingSettings}
              aria-expanded={controlsOpen}
              title={t.readingSettings}
            >
              <SlidersHorizontal className="h-[19px] w-[19px]" />
            </button>
          </div>

          {/* Desktop toolbar (preserved unchanged) */}
          <div className="hidden sm:flex items-center gap-1 shrink-0">
            {/* Font size controls */}
            <div className="flex items-center rounded-xl border border-current/15 overflow-hidden">
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.max(15, s - 2))}
                className="px-2 py-1 text-xs font-semibold hover:bg-current/10"
                title={t.fontSize}
                aria-label="Decrease font size"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => setRelaxedSpacing((v) => !v)}
                className="px-2 py-1 text-[10px] border-x border-current/15 hover:bg-current/10"
                title={relaxedSpacing ? t.spacingRelaxed : t.spacingNormal}
              >
                <Type className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.min(26, s + 2))}
                className="px-2 py-1 text-xs font-semibold hover:bg-current/10"
                title={t.fontSize}
                aria-label="Increase font size"
              >
                A+
              </button>
            </div>

            {/* Theme cycle */}
            <button
              type="button"
              onClick={() =>
                setReaderTheme((prev) =>
                  prev === 'dark' ? 'sepia' : prev === 'sepia' ? 'light' : 'dark',
                )
              }
              className="rounded-xl p-2 hover:bg-current/10 transition-colors"
              title={t.theme}
              aria-label={t.theme}
            >
              {readerTheme === 'dark' ? (
                <Moon className="h-4 w-4" />
              ) : readerTheme === 'light' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <span className="inline-block h-4 w-4 rounded-full bg-[#e6d5b2] border border-[#8f764d]" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onToggleFavorite(book)}
              className={`rounded-xl p-2 hover:bg-current/10 transition-colors ${
                isFavorite ? 'text-rose-400' : ''
              }`}
              aria-label="Favorite"
            >
              <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>

            <button
              type="button"
              onClick={() => setLicenseOpen(true)}
              className="rounded-xl p-2 hover:bg-current/10 transition-colors"
              title={t.sourceInfo}
              aria-label={t.sourceInfo}
            >
              <Info className="h-4 w-4" />
            </button>

            {bookData && bookData.totalChapters > 1 && (
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-current/15 px-2.5 py-1.5 text-xs font-medium hover:bg-current/10 transition-colors"
              >
                <List className="h-3.5 w-3.5" />
                <span className="hidden md:inline">{t.chapters}</span>
              </button>
            )}
          </div>
        </div>

        {/* Reading Progress Bar */}
        <div className="h-0.5 w-full bg-current/10">
          <div
            className="h-full bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-purple)] transition-all duration-200"
            style={{ width: `${overallPercent}%` }}
          />
        </div>
      </header>

      {/* Scrollable Reading Surface */}
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain touch-pan-y pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pt-4 pb-10 sm:px-8 sm:py-10"
        style={{ WebkitOverflowScrolling: 'touch', scrollBehavior: 'auto' }}
      >
        <div className="mx-auto w-full max-w-[68ch] pb-10 sm:pb-24">
          {loading && (
            <div className="flex flex-col items-center justify-center gap-3 py-24">
              <Loader2 className="h-7 w-7 animate-spin text-[var(--accent-blue)]" />
              <p className={`text-sm ${mutedClass}`}>{t.loadingBook}</p>
            </div>
          )}

          {!loading && error && (
            <div className="my-12 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-6 text-center space-y-3">
              <AlertCircle className="mx-auto h-7 w-7 text-rose-400" />
              <p className="text-sm leading-relaxed text-rose-300">{error}</p>
              <button
                type="button"
                onClick={() => setReloadTick((v) => v + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/20 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/30 transition-colors"
              >
                <RotateCw className="h-3.5 w-3.5" />
                {t.retry}
              </button>
            </div>
          )}

          {!loading && !error && bookData && (
            <>
              {/* Subtle tip bar */}
              <div className={`mb-5 sm:mb-6 text-xs ${mutedClass}`}>
                <span>{t.tapHint}</span>
              </div>

              {/* Chapter Heading (with authentic book cover on opening chapter) */}
              <div className="mb-8 border-b border-current/10 pb-5">
                {bookData.chapter.index === 0 ? (
                  <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-5">
                    <button
                      type="button"
                      onClick={() => setLicenseOpen(true)}
                      className="w-24 sm:w-28 shrink-0 focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)] rounded-xl transition-transform hover:scale-[1.02]"
                      title={t.sourceInfo}
                      aria-label={t.sourceInfo}
                    >
                      <BookCover book={book} size="sm" priority />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${mutedClass}`}>
                        {book.author} · {book.year} · {book.level}
                      </p>
                      <h2
                        className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight"
                        style={{ fontFamily: 'Georgia, Cambria, "Times New Roman", serif' }}
                      >
                        {bookData.chapter.title}
                      </h2>
                      <p className={`mt-2 text-xs leading-relaxed ${mutedClass} max-w-xl`}>
                        {book.description[language]}
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className={`text-[11px] font-semibold uppercase tracking-[0.16em] ${mutedClass}`}>
                      {bookData.totalChapters > 1
                        ? `${t.chapterLabel} ${bookData.chapter.index + 1} / ${bookData.totalChapters}`
                        : book.title}
                    </p>
                    <h2
                      className="mt-1.5 text-2xl sm:text-3xl font-bold tracking-tight"
                      style={{ fontFamily: 'Georgia, Cambria, "Times New Roman", serif' }}
                    >
                      {bookData.chapter.title}
                    </h2>
                  </>
                )}
              </div>

              {/* Clickable Word Paragraphs (memoized + delegated click handler) */}
              <ChapterParagraphs
                paragraphs={bookData.chapter.paragraphs}
                selectedKey={selectedKey}
                activeWordHighlight={activeWordHighlight}
                fontSize={fontSize}
                relaxedSpacing={relaxedSpacing}
                onWordSelect={handleWordSelect}
              />

              {/* Chapter Navigation Footer */}
              <div className="mt-12 flex items-center justify-between gap-3 border-t border-current/10 pt-6">
                <button
                  type="button"
                  disabled={chapterIndex <= 0}
                  onClick={() => setChapterIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-current/15 px-4 py-2 text-xs font-semibold hover:bg-current/10 disabled:opacity-35 disabled:pointer-events-none transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                  {t.prevChapter}
                </button>

                <span className={`text-xs font-medium ${mutedClass}`}>
                  {overallPercent}%
                </span>

                {chapterIndex < bookData.totalChapters - 1 ? (
                  <button
                    type="button"
                    onClick={() =>
                      setChapterIndex((i) => Math.min(bookData.totalChapters - 1, i + 1))
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-purple)] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 transition-opacity"
                  >
                    {t.nextChapter}
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ) : (
                  <span className="text-xs font-semibold text-emerald-400">
                    {t.endOfBook}
                  </span>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Mobile Compact Bottom Chapter Bar (safe-area aware, hidden on desktop) */}
      {!loading && !error && bookData && (
        <footer
          className={`sm:hidden shrink-0 border-t backdrop-blur-md pb-[env(safe-area-inset-bottom)] pl-[max(0.5rem,env(safe-area-inset-left))] pr-[max(0.5rem,env(safe-area-inset-right))] ${barClass}`}
        >
          <div className="flex h-12 items-center justify-between gap-2">
            <button
              type="button"
              disabled={chapterIndex <= 0}
              onClick={() => setChapterIndex((i) => Math.max(0, i - 1))}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl px-2.5 text-xs font-semibold hover:bg-current/10 disabled:opacity-30 disabled:pointer-events-none transition-colors shrink-0"
              aria-label={t.prevChapter}
            >
              <ChevronLeft className="h-4 w-4" />
              <span>{t.prevChapter}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (bookData.totalChapters > 1) {
                  setControlsOpen(false);
                  setDrawerOpen(true);
                }
              }}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-2 text-[11px] font-medium ${mutedClass} ${
                bookData.totalChapters > 1 ? 'hover:bg-current/10' : ''
              }`}
            >
              {bookData.totalChapters > 1 && (
                <span>
                  {chapterIndex + 1}/{bookData.totalChapters} ·
                </span>
              )}
              <span>{overallPercent}%</span>
            </button>

            {chapterIndex < bookData.totalChapters - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setChapterIndex((i) => Math.min(bookData.totalChapters - 1, i + 1))
                }
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl px-2.5 text-xs font-semibold text-[var(--accent-blue)] hover:bg-current/10 transition-colors shrink-0"
                aria-label={t.nextChapter}
              >
                <span>{t.nextChapter}</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <span className="px-2.5 text-[11px] font-semibold text-emerald-500 dark:text-emerald-400 shrink-0">
                100%
              </span>
            )}
          </div>
        </footer>
      )}

      {/* Mobile Compact Reading Settings Sheet (does not occupy permanent space) */}
      {controlsOpen && (
        <div
          className="sm:hidden fixed inset-0 z-[110] flex items-end bg-black/50 backdrop-blur-[2px]"
          onClick={() => setControlsOpen(false)}
        >
          <div
            className={`w-full rounded-t-3xl border-t px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl space-y-4 ${barClass}`}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={t.readingSettings}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">{t.readingSettings}</h3>
              <button
                type="button"
                onClick={() => setControlsOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl hover:bg-current/10"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Font size */}
            <div className="flex items-center justify-between gap-3">
              <span className={`text-xs font-medium ${mutedClass}`}>{t.fontSize}</span>
              <div className="flex items-center rounded-xl border border-current/15 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setFontSize((s) => Math.max(15, s - 2))}
                  className="min-h-[40px] px-4 text-sm font-semibold hover:bg-current/10 active:bg-current/15"
                  aria-label="Decrease font size"
                >
                  A-
                </button>
                <span className={`min-w-[44px] text-center text-xs font-mono border-x border-current/15 py-2 ${mutedClass}`}>
                  {fontSize}px
                </span>
                <button
                  type="button"
                  onClick={() => setFontSize((s) => Math.min(26, s + 2))}
                  className="min-h-[40px] px-4 text-sm font-semibold hover:bg-current/10 active:bg-current/15"
                  aria-label="Increase font size"
                >
                  A+
                </button>
              </div>
            </div>

            {/* Line spacing */}
            <div className="flex items-center justify-between gap-3">
              <span className={`text-xs font-medium ${mutedClass}`}>{t.spacingLabel}</span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setRelaxedSpacing(false)}
                  className={`min-h-[40px] rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                    !relaxedSpacing
                      ? 'border-[var(--accent-blue)] bg-[var(--accent-blue)]/15 text-[var(--accent-blue)]'
                      : 'border-current/15 hover:bg-current/10'
                  }`}
                >
                  {t.spacingNormal}
                </button>
                <button
                  type="button"
                  onClick={() => setRelaxedSpacing(true)}
                  className={`min-h-[40px] rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                    relaxedSpacing
                      ? 'border-[var(--accent-blue)] bg-[var(--accent-blue)]/15 text-[var(--accent-blue)]'
                      : 'border-current/15 hover:bg-current/10'
                  }`}
                >
                  {t.spacingRelaxed}
                </button>
              </div>
            </div>

            {/* Theme */}
            <div className="flex items-center justify-between gap-3">
              <span className={`text-xs font-medium ${mutedClass}`}>{t.theme}</span>
              <div className="flex items-center gap-1.5">
                {(['light', 'sepia', 'dark'] as ReaderTheme[]).map((mode) => {
                  const active = readerTheme === mode;
                  const label =
                    mode === 'light' ? t.themeLight : mode === 'sepia' ? t.themeSepia : t.themeDark;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setReaderTheme(mode)}
                      className={`min-h-[40px] rounded-xl border px-3 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[var(--accent-blue)] bg-[var(--accent-blue)]/15 text-[var(--accent-blue)]'
                          : 'border-current/15 hover:bg-current/10'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Favorite & Source info quick actions */}
            <div className="flex items-center gap-2 pt-2 border-t border-current/10">
              <button
                type="button"
                onClick={() => onToggleFavorite(book)}
                className={`flex-1 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-current/15 px-3 text-xs font-semibold hover:bg-current/10 ${
                  isFavorite ? 'text-rose-400 border-rose-400/30 bg-rose-500/10' : ''
                }`}
              >
                <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
                <span>{isFavorite ? t.favorited : t.favorite}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setControlsOpen(false);
                  setLicenseOpen(true);
                }}
                className="flex-1 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-current/15 px-3 text-xs font-semibold hover:bg-current/10"
              >
                <Info className="h-4 w-4" />
                <span>{t.sourceInfo}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chapter Drawer */}
      {drawerOpen && bookData && (
        <div
          className="fixed inset-0 z-[110] flex justify-end bg-black/60 backdrop-blur-sm"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className={`flex h-full w-full max-w-sm flex-col border-l shadow-2xl pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] ${barClass}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-current/10 px-4 py-3.5 gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 shrink-0">
                  <BookCover book={book} size="sm" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold truncate">{book.title}</h3>
                  <p className={`text-[11px] truncate ${mutedClass}`}>
                    {bookData.totalChapters} {t.chapters.toLowerCase()}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="rounded-lg p-2 hover:bg-current/10 shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-y-contain p-2 space-y-1">
              {bookData.chapters.map((ch) => {
                const active = ch.index === chapterIndex;
                return (
                  <button
                    key={ch.index}
                    type="button"
                    onClick={() => {
                      setChapterIndex(ch.index);
                      setDrawerOpen(false);
                    }}
                    className={`w-full rounded-xl px-3 py-3 text-left transition-colors ${
                      active
                        ? 'bg-gradient-to-r from-[var(--accent-blue)]/20 to-[var(--accent-purple)]/20 border border-[var(--accent-blue)]/40'
                        : 'hover:bg-current/5 border border-transparent'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium line-clamp-2">{ch.title}</span>
                      <span className={`shrink-0 text-[10px] ${mutedClass}`}>
                        {ch.wordCount} {t.words}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      )}

      {/* Word Translator Popover */}
      {selectedWord && (
        <WordTranslatorPopover
          selectedWord={selectedWord}
          sentence={selectedSentence}
          anchorRect={anchorRect}
          loading={translating}
          error={translateError}
          saveError={saveError}
          result={translationResult}
          isSaved={isCurrentWordSaved}
          savedOtherLanguageNote={savedOtherLanguageNote}
          savingVocab={savingVocab}
          language={language}
          readerTheme={readerTheme}
          onClose={handleClosePopover}
          onRetry={handleRetryPopover}
          onSaveVocabulary={handleSaveVocabulary}
          onRemoveVocabulary={handleRemoveVocabulary}
        />
      )}

      {/* Source & License Modal */}
      {licenseOpen && (
        <div className="relative z-[130]">
          <BookLicenseModal
            book={book}
            language={language}
            onClose={() => setLicenseOpen(false)}
          />
        </div>
      )}
    </div>
  );

  if (typeof document === 'undefined') {
    return readerContent;
  }
  return createPortal(readerContent, document.body);
};
