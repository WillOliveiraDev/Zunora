import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  BookOpen,
  Languages,
  Loader2,
  Search,
  Trash2,
  Volume2,
} from 'lucide-react';
import { VocabularyItemRecord, WordTranslationResult } from '../../types/reading.ts';
import {
  playEnglishPronunciation,
  translateWordInContext,
} from '../../services/readingApi.ts';
import {
  getLanguageDirection,
  getLanguageDisplayLabel,
  isSameLanguage,
  normalizeLanguageCode,
} from '../../utils/languages.ts';

interface MyVocabularyPanelProps {
  items: VocabularyItemRecord[];
  targetLanguage: string;
  language: 'pt' | 'en' | 'es';
  onDelete: (vocabId: string) => void;
  onOpenBookById: (bookId: string) => void;
}

const LABELS = {
  pt: {
    searchPlaceholder: 'Buscar palavra ou tradução...',
    allBooks: 'Todos os livros',
    allLanguages: 'Todos os idiomas',
    sortNewest: 'Mais recentes',
    sortAlpha: 'A–Z',
    emptyTitle: 'Seu vocabulário ainda está vazio',
    emptyDesc:
      'Abra qualquer livro da biblioteca e clique em uma palavra para ver a tradução em contexto e salvá-la aqui.',
    noResults: 'Nenhuma palavra encontrada com esse filtro.',
    listen: 'Ouvir pronúncia',
    remove: 'Remover palavra',
    savedOn: 'Salvo em',
    openBook: 'Abrir livro',
    countSingular: 'palavra salva',
    countPlural: 'palavras salvas',
    viewInCurrent: 'Ver em',
    translating: 'Traduzindo...',
    translateError: 'Não foi possível consultar a tradução neste idioma agora.',
    originalPreserved: 'Registro original preservado',
  },
  en: {
    searchPlaceholder: 'Search word or translation...',
    allBooks: 'All books',
    allLanguages: 'All languages',
    sortNewest: 'Newest',
    sortAlpha: 'A–Z',
    emptyTitle: 'Your vocabulary list is empty',
    emptyDesc:
      'Open any book from the library and click a word to see its contextual translation and save it here.',
    noResults: 'No saved words match your filter.',
    listen: 'Play pronunciation',
    remove: 'Remove word',
    savedOn: 'Saved on',
    openBook: 'Open book',
    countSingular: 'saved word',
    countPlural: 'saved words',
    viewInCurrent: 'View in',
    translating: 'Translating...',
    translateError: 'Could not look up the translation in this language right now.',
    originalPreserved: 'Original entry preserved',
  },
  es: {
    searchPlaceholder: 'Buscar palabra o traducción...',
    allBooks: 'Todos los libros',
    allLanguages: 'Todos los idiomas',
    sortNewest: 'Más recientes',
    sortAlpha: 'A–Z',
    emptyTitle: 'Tu vocabulario aún está vacío',
    emptyDesc:
      'Abre cualquier libro de la biblioteca y pulsa una palabra para ver su traducción en contexto y guardarla aquí.',
    noResults: 'Ninguna palabra coincide con el filtro.',
    listen: 'Escuchar pronunciación',
    remove: 'Eliminar palabra',
    savedOn: 'Guardado el',
    openBook: 'Abrir libro',
    countSingular: 'palabra guardada',
    countPlural: 'palabras guardadas',
    viewInCurrent: 'Ver en',
    translating: 'Traduciendo...',
    translateError: 'No se pudo consultar la traducción en este idioma ahora.',
    originalPreserved: 'Registro original preservado',
  },
};

export const MyVocabularyPanel: React.FC<MyVocabularyPanelProps> = ({
  items,
  targetLanguage,
  language,
  onDelete,
  onOpenBookById,
}) => {
  const t = LABELS[language];
  const [search, setSearch] = useState('');
  const [selectedBook, setSelectedBook] = useState('all');
  const [selectedLang, setSelectedLang] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'alpha'>('newest');
  const [playingId, setPlayingId] = useState<string | null>(null);

  // Ephemeral live lookup map keyed by `${vocabId}:${targetLanguage}` — preserves original saved docs untouched
  const [altLookupMap, setAltLookupMap] = useState<Record<string, WordTranslationResult>>({});
  const [altLoadingMap, setAltLoadingMap] = useState<Record<string, boolean>>({});
  const [altErrorMap, setAltErrorMap] = useState<Record<string, string>>({});

  const currentLangLabel = getLanguageDisplayLabel(targetLanguage);

  const uniqueBooks = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) {
      if (!map.has(item.bookId)) {
        map.set(item.bookId, item.bookTitle);
      }
    }
    return Array.from(map.entries()).map(([id, title]) => ({ id, title }));
  }, [items]);

  const uniqueLanguages = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of items) {
      const code = normalizeLanguageCode(item.targetLanguage, language);
      if (!map.has(code)) {
        map.set(code, getLanguageDisplayLabel(code));
      }
    }
    return Array.from(map.entries()).map(([code, label]) => ({ code, label }));
  }, [items, language]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = items.filter((item) => {
      if (selectedBook !== 'all' && item.bookId !== selectedBook) return false;
      if (selectedLang !== 'all' && !isSameLanguage(item.targetLanguage, selectedLang)) {
        return false;
      }
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.translation.toLowerCase().includes(q) ||
        (item.lemma || '').toLowerCase().includes(q) ||
        item.bookTitle.toLowerCase().includes(q) ||
        getLanguageDisplayLabel(item.targetLanguage).toLowerCase().includes(q)
      );
    });
    if (sortBy === 'alpha') {
      return [...list].sort((a, b) => a.word.localeCompare(b.word));
    }
    return [...list].sort((a, b) => b.createdAtMs - a.createdAtMs);
  }, [items, search, selectedBook, selectedLang, sortBy]);

  const formatDate = (ms: number) => {
    try {
      return new Intl.DateTimeFormat(
        language === 'pt' ? 'pt-BR' : language === 'es' ? 'es-ES' : 'en-US',
        { day: '2-digit', month: 'short', year: 'numeric' },
      ).format(new Date(ms));
    } catch {
      return '';
    }
  };

  const handlePlay = async (item: VocabularyItemRecord) => {
    setPlayingId(item.vocabId);
    try {
      await playEnglishPronunciation(item.word, item.audioUrl);
    } finally {
      setPlayingId(null);
    }
  };

  const handleCheckInCurrentLanguage = async (item: VocabularyItemRecord) => {
    const key = `${item.vocabId}:${targetLanguage}`;
    if (altLoadingMap[key]) return;
    setAltLoadingMap((prev) => ({ ...prev, [key]: true }));
    setAltErrorMap((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
    try {
      const res = await translateWordInContext({
        word: item.word,
        sentence: item.sentence,
        bookTitle: item.bookTitle,
        targetLanguage,
        uiLanguage: language,
      });
      setAltLookupMap((prev) => ({ ...prev, [key]: res }));
    } catch {
      setAltErrorMap((prev) => ({ ...prev, [key]: t.translateError }));
    } finally {
      setAltLoadingMap((prev) => ({ ...prev, [key]: false }));
    }
  };

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-14 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-blue)]/15 text-[var(--accent-blue)]">
          <BookOpen className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-[var(--text-primary)]">{t.emptyTitle}</h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-secondary)]">
          {t.emptyDesc}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-blue)] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedBook}
            onChange={(e) => setSelectedBook(e.target.value)}
            className="rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-[#426BFF] focus:outline-none focus:ring-2 focus:ring-[#426BFF]/30 max-w-[180px] [color-scheme:light] dark:[color-scheme:dark]"
          >
            <option value="all" className="bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100">
              {t.allBooks}
            </option>
            {uniqueBooks.map((b) => (
              <option
                key={b.id}
                value={b.id}
                className="bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100"
              >
                {b.title}
              </option>
            ))}
          </select>

          {uniqueLanguages.length > 1 && (
            <select
              value={selectedLang}
              onChange={(e) => setSelectedLang(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-[#426BFF] focus:outline-none focus:ring-2 focus:ring-[#426BFF]/30 max-w-[180px] [color-scheme:light] dark:[color-scheme:dark]"
            >
              <option value="all" className="bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100">
                {t.allLanguages}
              </option>
              {uniqueLanguages.map((l) => (
                <option
                  key={l.code}
                  value={l.code}
                  className="bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100"
                >
                  {l.label}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => setSortBy((prev) => (prev === 'newest' ? 'alpha' : 'newest'))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            {sortBy === 'newest' ? t.sortNewest : t.sortAlpha}
          </button>

          <span className="text-xs text-[var(--text-muted)] px-1">
            {filtered.length} {filtered.length === 1 ? t.countSingular : t.countPlural}
          </span>
        </div>
      </div>

      {/* Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
          {t.noResults}
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filtered.map((item) => {
            const differsFromCurrent = !isSameLanguage(item.targetLanguage, targetLanguage);
            const lookupKey = `${item.vocabId}:${targetLanguage}`;
            const altResult = altLookupMap[lookupKey];
            const altLoading = Boolean(altLoadingMap[lookupKey]);
            const altError = altErrorMap[lookupKey];

            return (
              <article
                key={item.vocabId}
                className="flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 transition-colors hover:border-[var(--accent-blue)]/35"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-[var(--text-primary)]">
                        {item.word}
                      </h3>
                      <button
                        type="button"
                        onClick={() => void handlePlay(item)}
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-blue)] hover:border-[var(--accent-blue)]/40 transition-colors ${
                          playingId === item.vocabId
                            ? 'text-[var(--accent-blue)] border-[var(--accent-blue)]/50'
                            : ''
                        }`}
                        title={t.listen}
                        aria-label={t.listen}
                      >
                        <Volume2
                          className={`h-3.5 w-3.5 ${playingId === item.vocabId ? 'animate-pulse' : ''}`}
                        />
                      </button>
                      {item.phonetic && (
                        <span className="text-xs font-mono text-[var(--text-muted)]">
                          {item.phonetic}
                        </span>
                      )}
                      {item.partOfSpeech && (
                        <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                          {item.partOfSpeech}
                        </span>
                      )}
                      <span className="rounded-md bg-[var(--accent-blue)]/10 px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent-blue)]">
                        {getLanguageDisplayLabel(item.targetLanguage)}
                      </span>
                    </div>
                    <p
                      dir={getLanguageDirection(item.targetLanguage)}
                      className="mt-1 text-sm font-semibold text-[var(--accent-blue)]"
                    >
                      {item.translation}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDelete(item.vocabId)}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-400 transition-colors"
                    title={t.remove}
                    aria-label={t.remove}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {item.contextMeaning && (
                  <p
                    dir={getLanguageDirection(item.targetLanguage)}
                    className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]"
                  >
                    {item.contextMeaning}
                  </p>
                )}

                {item.sentence && (
                  <blockquote className="mt-2.5 rounded-xl border-l-2 border-[var(--accent-purple)]/60 bg-[var(--bg-elevated)]/60 px-3 py-2 text-xs italic text-[var(--text-secondary)] line-clamp-3">
                    “{item.sentence}”
                  </blockquote>
                )}

                {/* On-demand lookup in current profile language (preserves original record intact) */}
                {differsFromCurrent && (
                  <div className="mt-2.5 space-y-1.5">
                    {!altResult ? (
                      <button
                        type="button"
                        disabled={altLoading}
                        onClick={() => void handleCheckInCurrentLanguage(item)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-blue)]/30 bg-[var(--accent-blue)]/10 px-2.5 py-1.5 text-[11px] font-medium text-[var(--accent-blue)] hover:bg-[var(--accent-blue)]/15 disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        {altLoading ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Languages className="h-3 w-3" />
                        )}
                        <span>
                          {altLoading
                            ? t.translating
                            : `${t.viewInCurrent} ${currentLangLabel}`}
                        </span>
                      </button>
                    ) : (
                      <div className="rounded-xl border border-[var(--accent-blue)]/25 bg-[var(--accent-blue)]/8 px-3 py-2 text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[10px] text-[var(--text-muted)]">
                          <span className="font-semibold text-[var(--accent-blue)]">
                            {currentLangLabel}
                          </span>
                          <span>{t.originalPreserved}</span>
                        </div>
                        <p
                          dir={getLanguageDirection(altResult.targetLanguage)}
                          className="font-semibold text-[var(--text-primary)]"
                        >
                          {altResult.translation}
                        </p>
                        {altResult.contextMeaning && (
                          <p
                            dir={getLanguageDirection(altResult.targetLanguage)}
                            className="text-[11px] text-[var(--text-secondary)] leading-relaxed"
                          >
                            {altResult.contextMeaning}
                          </p>
                        )}
                      </div>
                    )}
                    {altError && (
                      <p className="text-[11px] text-rose-500">{altError}</p>
                    )}
                  </div>
                )}

                <div className="mt-auto pt-3 flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] border-t border-[var(--border-subtle)] mt-3">
                  <button
                    type="button"
                    onClick={() => onOpenBookById(item.bookId)}
                    className="truncate font-medium text-[var(--text-secondary)] hover:text-[var(--accent-blue)] transition-colors"
                    title={t.openBook}
                  >
                    {item.bookTitle}
                  </button>
                  <span className="shrink-0">
                    {t.savedOn} {formatDate(item.createdAtMs)}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
