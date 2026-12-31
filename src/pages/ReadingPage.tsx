import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Clock,
  Heart,
  Library,
  Search,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useI18n } from '../contexts/I18nContext.tsx';
import { BOOKS_BY_ID, BOOKS_CATALOG } from '../data/booksCatalog.ts';
import {
  BookGenre,
  BookMetadata,
  CefrLevel,
  ReadingProgressRecord,
  VocabularyItemRecord,
} from '../types/reading.ts';
import {
  deleteVocabularyItem,
  subscribeReadingFavorites,
  subscribeReadingProgress,
  subscribeVocabulary,
  toggleReadingFavorite,
} from '../firebase/readingService.ts';
import {
  deleteGuestVocabularyItem,
  getGuestFavoriteIds,
  getGuestReadingProgressList,
  getGuestVocabulary,
  GUEST_USER_ID,
  subscribeGuestData,
  toggleGuestFavorite,
} from '../utils/guestStorage.ts';
import { resolveProfileTargetLanguage } from '../services/readingApi.ts';
import { BookCard } from '../components/reading/BookCard.tsx';
import { BookDetailsView } from '../components/reading/BookDetailsView.tsx';
import { BookLicenseModal } from '../components/reading/BookLicenseModal.tsx';
import { BookReader } from '../components/reading/BookReader.tsx';
import { MyVocabularyPanel } from '../components/reading/MyVocabularyPanel.tsx';

const CEFR_LEVELS: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

const GENRE_OPTIONS: BookGenre[] = [
  'children',
  'fable',
  'fairy_tale',
  'poetry',
  'fantasy',
  'adventure',
  'classic',
  'mystery',
  'sci_fi',
  'gothic',
  'romance',
  'philosophy',
];

const COPY = {
  pt: {
    title: 'Reading',
    subtitle: 'Clássicos reais em domínio público de A1 a C2, com tradução em contexto.',
    myBooksTitle: 'Meus livros',
    myBooksSubtitle: 'Retome sua leitura de onde parou, acesse favoritos e acompanhe obras concluídas.',
    vocabTitle: 'Vocabulário',
    vocabSubtitle: 'Revise e pratique as palavras salvas durante suas leituras.',
    tabLibrary: 'Biblioteca',
    tabMyBooks: 'Meus livros',
    tabVocabulary: 'Meu Vocabulário',
    completedBooks: 'Concluídos',
    myBooksEmptyTitle: 'Você ainda não tem livros salvos',
    myBooksEmptyDesc: 'Comece a ler um clássico na Biblioteca ou marque seus favoritos para acompanhá-los aqui.',
    exploreLibrary: 'Explorar biblioteca',
    searchPlaceholder: 'Buscar por título ou autor...',
    allLevels: 'Todos',
    allGenres: 'Todos os gêneros',
    clearFilters: 'Limpar filtros',
    continueReading: 'Continuar lendo',
    favorites: 'Favoritos',
    recommended: 'Recomendados para seu nível',
    popular: 'Populares',
    newPicks: 'Novidades para descobrir',
    fullCatalog: 'Todos os livros',
    filteredResults: 'Resultados da busca',
    booksCount: 'livros',
    showMore: 'Mostrar mais livros',
    emptySearch: 'Nenhum livro encontrado com esses filtros.',
    copyrightFooter:
      'Todos os textos são obras reais em domínio público nos EUA via Project Gutenberg (verifique a legislação do seu país). As capas exibem edições históricas em domínio público verificadas e registradas na fonte de cada livro.',
    statBooks: 'livros',
    statVocab: 'palavras salvas',
    statReading: 'em leitura',
    statFavorites: 'favoritos',
    genres: {
      children: 'Infantil',
      fable: 'Fábula',
      fairy_tale: 'Conto de Fadas',
      poetry: 'Poesia',
      fantasy: 'Fantasia',
      adventure: 'Aventura',
      classic: 'Clássico',
      mystery: 'Mistério',
      sci_fi: 'Ficção Científica',
      gothic: 'Gótico',
      romance: 'Romance',
      philosophy: 'Filosofia',
    } as Record<BookGenre, string>,
  },
  en: {
    title: 'Reading',
    subtitle: 'Real public-domain classics from A1 to C2 with contextual word translation.',
    myBooksTitle: 'My Books',
    myBooksSubtitle: 'Pick up where you left off, access favorites, and track finished books.',
    vocabTitle: 'Vocabulary',
    vocabSubtitle: 'Review and practice the words you saved while reading.',
    tabLibrary: 'Library',
    tabMyBooks: 'My Books',
    tabVocabulary: 'My Vocabulary',
    completedBooks: 'Completed',
    myBooksEmptyTitle: 'You have no saved books yet',
    myBooksEmptyDesc: 'Start reading a classic in the Library or mark your favorites to track them here.',
    exploreLibrary: 'Explore library',
    searchPlaceholder: 'Search by title or author...',
    allLevels: 'All',
    allGenres: 'All genres',
    clearFilters: 'Clear filters',
    continueReading: 'Continue Reading',
    favorites: 'Favorites',
    recommended: 'Recommended for your level',
    popular: 'Popular Classics',
    newPicks: 'New picks to discover',
    fullCatalog: 'All Books',
    filteredResults: 'Search Results',
    booksCount: 'books',
    showMore: 'Show more books',
    emptySearch: 'No books match your filters.',
    copyrightFooter:
      'All texts are real works in the US public domain via Project Gutenberg (verify local copyright laws in your country). Covers display verified public-domain historic editions credited inside each book’s source panel.',
    statBooks: 'books',
    statVocab: 'saved words',
    statReading: 'in progress',
    statFavorites: 'favorites',
    genres: {
      children: 'Children’s',
      fable: 'Fable',
      fairy_tale: 'Fairy Tale',
      poetry: 'Poetry',
      fantasy: 'Fantasy',
      adventure: 'Adventure',
      classic: 'Classic',
      mystery: 'Mystery',
      sci_fi: 'Sci-Fi',
      gothic: 'Gothic',
      romance: 'Romance',
      philosophy: 'Philosophy',
    } as Record<BookGenre, string>,
  },
  es: {
    title: 'Reading',
    subtitle: 'Clásicos reales de dominio público de A1 a C2, con traducción en contexto.',
    myBooksTitle: 'Mis libros',
    myBooksSubtitle: 'Retoma tu lectura donde lo dejaste, accede a favoritos y revisa los completados.',
    vocabTitle: 'Vocabulario',
    vocabSubtitle: 'Repasa y practica las palabras que guardaste al leer.',
    tabLibrary: 'Biblioteca',
    tabMyBooks: 'Mis libros',
    tabVocabulary: 'Mi Vocabulario',
    completedBooks: 'Completados',
    myBooksEmptyTitle: 'Aún no tienes libros guardados',
    myBooksEmptyDesc: 'Empieza a leer un clásico en la Biblioteca o marca tus favoritos para verlos aquí.',
    exploreLibrary: 'Explorar biblioteca',
    searchPlaceholder: 'Buscar por título o autor...',
    allLevels: 'Todos',
    allGenres: 'Todos los géneros',
    clearFilters: 'Limpiar filtros',
    continueReading: 'Continuar leyendo',
    favorites: 'Favoritos',
    recommended: 'Recomendados para tu nivel',
    popular: 'Populares',
    newPicks: 'Novedades para descubrir',
    fullCatalog: 'Todos los libros',
    filteredResults: 'Resultados',
    booksCount: 'libros',
    showMore: 'Mostrar más libros',
    emptySearch: 'No se encontraron libros con esos filtros.',
    copyrightFooter:
      'Todos los textos son obras reales de dominio público en EE. UU. vía Project Gutenberg (verifica la ley local de tu país). Las portadas muestran ediciones históricas verificadas en dominio público acreditadas en cada libro.',
    statBooks: 'libros',
    statVocab: 'palabras guardadas',
    statReading: 'en lectura',
    statFavorites: 'favoritos',
    genres: {
      children: 'Infantil',
      fable: 'Fábula',
      fairy_tale: 'Cuento',
      poetry: 'Poesía',
      fantasy: 'Fantasía',
      adventure: 'Aventura',
      classic: 'Clásico',
      mystery: 'Misterio',
      sci_fi: 'Ciencia Ficción',
      gothic: 'Gótico',
      romance: 'Romance',
      philosophy: 'Filosofía',
    } as Record<BookGenre, string>,
  },
};

type ReadingTab = 'library' | 'my_books' | 'vocabulary';

interface ReadingPageProps {
  activeTab?: ReadingTab;
  onTabChange?: (tab: ReadingTab) => void;
  onReaderOpenChange?: (open: boolean) => void;
}

export const ReadingPage: React.FC<ReadingPageProps> = ({
  activeTab: controlledTab,
  onTabChange,
  onReaderOpenChange,
}) => {
  const { user, profile, isGuest, guestProfile } = useAuth();
  const { language } = useI18n();
  const t = COPY[language];

  const [internalTab, setInternalTab] = useState<ReadingTab>(
    controlledTab ?? 'library',
  );
  const activeTab = controlledTab ?? internalTab;
  const setActiveTab = (tab: ReadingTab) => {
    setInternalTab(tab);
    onTabChange?.(tab);
  };
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<'ALL' | CefrLevel>('ALL');
  const [genreFilter, setGenreFilter] = useState<'ALL' | BookGenre>('ALL');
  const [visibleLimit, setVisibleLimit] = useState(12);

  const [selectedBook, setSelectedBook] = useState<BookMetadata | null>(null);
  const [activeBook, setActiveBook] = useState<BookMetadata | null>(null);
  const [licenseBook, setLicenseBook] = useState<BookMetadata | null>(null);

  useEffect(() => {
    setSelectedBook(null);
  }, [activeTab]);

  useEffect(() => {
    if (!selectedBook || activeBook || licenseBook) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedBook(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedBook, activeBook, licenseBook]);

  useEffect(() => {
    onReaderOpenChange?.(Boolean(activeBook));
  }, [activeBook, onReaderOpenChange]);

  useEffect(() => {
    return () => {
      onReaderOpenChange?.(false);
    };
  }, [onReaderOpenChange]);

  const [progressList, setProgressList] = useState<ReadingProgressRecord[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [vocabItems, setVocabItems] = useState<VocabularyItemRecord[]>([]);

  const activeUserId = isGuest ? GUEST_USER_ID : (user?.uid ?? '');
  const userLevel: CefrLevel =
    ((isGuest ? guestProfile?.englishLevel : profile?.englishLevel) as CefrLevel) || 'A2';
  const targetLanguage = resolveProfileTargetLanguage(
    isGuest ? guestProfile?.nativeLanguage : profile?.nativeLanguage,
    language,
  );

  useEffect(() => {
    if (isGuest) {
      const syncLocal = () => {
        setProgressList(getGuestReadingProgressList());
        setFavoriteIds(getGuestFavoriteIds());
        setVocabItems(getGuestVocabulary());
      };
      syncLocal();
      return subscribeGuestData(syncLocal);
    }
    if (!user?.uid) return;
    const unsubProgress = subscribeReadingProgress(user.uid, setProgressList);
    const unsubFavs = subscribeReadingFavorites(user.uid, setFavoriteIds);
    const unsubVocab = subscribeVocabulary(user.uid, setVocabItems);
    return () => {
      unsubProgress();
      unsubFavs();
      unsubVocab();
    };
  }, [isGuest, user?.uid]);

  const progressMap = useMemo(() => {
    const map = new Map<string, ReadingProgressRecord>();
    for (const item of progressList) {
      map.set(item.bookId, item);
    }
    return map;
  }, [progressList]);

  const handleToggleFavorite = (book: BookMetadata) => {
    if (isGuest) {
      toggleGuestFavorite(book.id);
      return;
    }
    if (!user?.uid) return;
    const current = favoriteIds.has(book.id);
    // Optimistic update
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (current) next.delete(book.id);
      else next.add(book.id);
      return next;
    });
    void toggleReadingFavorite(user.uid, book.id, current).catch(() => {
      // Revert if Firestore rejects
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (current) next.add(book.id);
        else next.delete(book.id);
        return next;
      });
    });
  };

  const handleDeleteVocab = (vocabId: string) => {
    if (isGuest) {
      deleteGuestVocabularyItem(vocabId);
      return;
    }
    void deleteVocabularyItem(vocabId).catch(() => {});
  };

  const isFiltering =
    search.trim().length > 0 || levelFilter !== 'ALL' || genreFilter !== 'ALL';

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return BOOKS_CATALOG.filter((book) => {
      if (levelFilter !== 'ALL' && book.level !== levelFilter) return false;
      if (genreFilter !== 'ALL' && book.genre !== genreFilter) return false;
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q)
      );
    });
  }, [search, levelFilter, genreFilter]);

  const continueBooks = useMemo(() => {
    return progressList
      .filter((p) => !p.completed)
      .map((p) => BOOKS_BY_ID.get(p.bookId))
      .filter((b): b is BookMetadata => Boolean(b))
      .slice(0, 6);
  }, [progressList]);

  const completedBooks = useMemo(() => {
    return progressList
      .filter((p) => p.completed)
      .map((p) => BOOKS_BY_ID.get(p.bookId))
      .filter((b): b is BookMetadata => Boolean(b));
  }, [progressList]);

  const favoriteBooks = useMemo(() => {
    return BOOKS_CATALOG.filter((b) => favoriteIds.has(b.id));
  }, [favoriteIds]);

  const recommendedBooks = useMemo(() => {
    return BOOKS_CATALOG.filter((b) => b.level === userLevel).slice(0, 6);
  }, [userLevel]);

  const popularBooks = useMemo(() => {
    return BOOKS_CATALOG.filter((b) => b.popular).slice(0, 6);
  }, []);

  const newPicksBooks = useMemo(() => {
    const exclude = new Set([
      ...recommendedBooks.map((b) => b.id),
      ...popularBooks.map((b) => b.id),
    ]);
    return BOOKS_CATALOG.filter((b) => !exclude.has(b.id)).slice(0, 6);
  }, [recommendedBooks, popularBooks]);

  const renderGrid = (books: BookMetadata[]) => (
    <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
      {books.map((book) => (
        <BookCard
          key={book.id}
          book={book}
          language={language}
          isFavorite={favoriteIds.has(book.id)}
          progress={progressMap.get(book.id)}
          onOpenBook={setSelectedBook}
          onToggleFavorite={handleToggleFavorite}
          onShowLicense={setLicenseBook}
        />
      ))}
    </div>
  );

  return (
    <div className="space-y-6 pb-10">
      {selectedBook ? (
        <BookDetailsView
          book={selectedBook}
          language={language}
          isFavorite={favoriteIds.has(selectedBook.id)}
          progress={progressMap.get(selectedBook.id)}
          onBack={() => setSelectedBook(null)}
          onStartReading={(book) => setActiveBook(book)}
          onToggleFavorite={handleToggleFavorite}
          onShowLicense={setLicenseBook}
        />
      ) : (
        <>
          {/* Header & Tabs (tabs hidden on mobile to avoid duplicating drawer navigation) */}
          <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            {activeTab === 'my_books'
              ? t.myBooksTitle
              : activeTab === 'vocabulary'
                ? t.vocabTitle
                : t.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)] max-w-2xl">
            {activeTab === 'my_books'
              ? t.myBooksSubtitle
              : activeTab === 'vocabulary'
                ? t.vocabSubtitle
                : t.subtitle}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Library className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
              <strong className="text-[var(--text-primary)]">{BOOKS_CATALOG.length}</strong>{' '}
              {t.statBooks}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[var(--accent-purple)]" />
              <strong className="text-[var(--text-primary)]">{continueBooks.length}</strong>{' '}
              {t.statReading}
            </span>
            {activeTab === 'my_books' ? (
              <span className="inline-flex items-center gap-1.5">
                <Heart className="h-3.5 w-3.5 text-rose-400" />
                <strong className="text-[var(--text-primary)]">{favoriteBooks.length}</strong>{' '}
                {t.statFavorites}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <Bookmark className="h-3.5 w-3.5 text-emerald-400" />
                <strong className="text-[var(--text-primary)]">{vocabItems.length}</strong>{' '}
                {t.statVocab}
              </span>
            )}
          </div>
        </div>

        <div className="hidden sm:inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'library'
                ? 'bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-purple)] text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            {t.tabLibrary}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('my_books')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'my_books'
                ? 'bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-purple)] text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Library className="h-3.5 w-3.5" />
            {t.tabMyBooks}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('vocabulary')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'vocabulary'
                ? 'bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-purple)] text-white shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            {t.tabVocabulary}
            {vocabItems.length > 0 && (
              <span
                className={`ml-0.5 rounded px-1.5 py-0.5 text-[10px] leading-none ${
                  activeTab === 'vocabulary'
                    ? 'bg-white/20 text-white'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                {vocabItems.length}
              </span>
            )}
          </button>
        </div>
      </header>

      {activeTab === 'vocabulary' ? (
        <MyVocabularyPanel
          items={vocabItems}
          targetLanguage={targetLanguage}
          language={language}
          onDelete={handleDeleteVocab}
          onOpenBookById={(bookId) => {
            const b = BOOKS_BY_ID.get(bookId);
            if (b) setActiveBook(b);
          }}
        />
      ) : activeTab === 'my_books' ? (
        continueBooks.length === 0 &&
        favoriteBooks.length === 0 &&
        completedBooks.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-14 text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-gradient-to-br from-[#315BDB]/15 to-[#713CEB]/18 border border-[#426BFF]/20 dark:border-[#9565F5]/25 flex items-center justify-center">
              <Library className="w-7 h-7 text-[#426BFF] dark:text-[#9565F5]" />
            </div>
            <div className="space-y-1.5 max-w-sm mx-auto">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                {t.myBooksEmptyTitle}
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {t.myBooksEmptyDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('library')}
              className="zunora-btn-primary inline-flex items-center gap-2 h-11 px-5 rounded-xl text-sm font-semibold cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              {t.exploreLibrary}
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            {continueBooks.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[var(--accent-blue)]" />
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    {t.continueReading}
                  </h2>
                </div>
                {renderGrid(continueBooks)}
              </section>
            )}

            {favoriteBooks.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <Heart className="h-4 w-4 text-rose-400 fill-current" />
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    {t.favorites}
                  </h2>
                </div>
                {renderGrid(favoriteBooks)}
              </section>
            )}

            {completedBooks.length > 0 && (
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    {t.completedBooks}
                  </h2>
                </div>
                {renderGrid(completedBooks)}
              </section>
            )}
          </div>
        )
      ) : (
        <>
          {/* Search & Filters */}
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 sm:p-4 space-y-3">
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setVisibleLimit(12);
                  }}
                  placeholder={t.searchPlaceholder}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 py-2 pl-9 pr-8 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-blue)] focus:outline-none"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    aria-label="Clear search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <select
                value={genreFilter}
                onChange={(e) => {
                  setGenreFilter(e.target.value as 'ALL' | BookGenre);
                  setVisibleLimit(12);
                }}
                className="rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:border-[#426BFF] focus:outline-none focus:ring-2 focus:ring-[#426BFF]/30 sm:w-[190px] [color-scheme:light] dark:[color-scheme:dark]"
              >
                <option value="ALL" className="bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100">
                  {t.allGenres}
                </option>
                {GENRE_OPTIONS.map((g) => (
                  <option
                    key={g}
                    value={g}
                    className="bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100"
                  >
                    {t.genres[g]}
                  </option>
                ))}
              </select>

              {isFiltering && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setLevelFilter('ALL');
                    setGenreFilter('ALL');
                  }}
                  className="rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors shrink-0"
                >
                  {t.clearFilters}
                </button>
              )}
            </div>

            {/* CEFR level filter bar */}
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setLevelFilter('ALL');
                  setVisibleLimit(12);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  levelFilter === 'ALL'
                    ? 'bg-[var(--accent-blue)] text-white'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.allLevels}
              </button>
              {CEFR_LEVELS.map((lvl) => {
                const count = BOOKS_CATALOG.filter((b) => b.level === lvl).length;
                const active = levelFilter === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      setLevelFilter(lvl);
                      setVisibleLimit(12);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-purple)] text-white'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {lvl}{' '}
                    <span className={`ml-0.5 text-[10px] ${active ? 'text-white/80' : 'text-[var(--text-muted)]'}`}>
                      ({count})
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {isFiltering ? (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  {t.filteredResults}
                </h2>
                <span className="text-xs text-[var(--text-muted)]">
                  {filteredBooks.length} {t.booksCount}
                </span>
              </div>
              {filteredBooks.length === 0 ? (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-12 text-center text-sm text-[var(--text-secondary)]">
                  {t.emptySearch}
                </div>
              ) : (
                renderGrid(filteredBooks)
              )}
            </section>
          ) : (
            <div className="space-y-8">
              {/* Continue Reading */}
              {continueBooks.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[var(--accent-blue)]" />
                    <h2 className="text-base font-semibold text-[var(--text-primary)]">
                      {t.continueReading}
                    </h2>
                  </div>
                  {renderGrid(continueBooks)}
                </section>
              )}

              {/* Favorites */}
              {favoriteBooks.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Heart className="h-4 w-4 text-rose-400 fill-current" />
                    <h2 className="text-base font-semibold text-[var(--text-primary)]">
                      {t.favorites}
                    </h2>
                  </div>
                  {renderGrid(favoriteBooks)}
                </section>
              )}

              {/* Recommended for User Level */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[var(--accent-purple)]" />
                    <h2 className="text-base font-semibold text-[var(--text-primary)]">
                      {t.recommended}{' '}
                      <span className="text-[var(--accent-purple)]">({userLevel})</span>
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setLevelFilter(userLevel)}
                    className="text-xs font-medium text-[var(--accent-blue)] hover:underline"
                  >
                    {userLevel} ({BOOKS_CATALOG.filter((b) => b.level === userLevel).length})
                  </button>
                </div>
                {renderGrid(recommendedBooks)}
              </section>

              {/* Popular Classics */}
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[var(--accent-blue)]" />
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    {t.popular}
                  </h2>
                </div>
                {renderGrid(popularBooks)}
              </section>

              {/* Fresh Discovery Picks */}
              {newPicksBooks.length > 0 && (
                <section className="space-y-3">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-[var(--accent-purple)]" />
                    <h2 className="text-base font-semibold text-[var(--text-primary)]">
                      {t.newPicks}
                    </h2>
                  </div>
                  {renderGrid(newPicksBooks)}
                </section>
              )}

              {/* Full Catalog with Progressive Load */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Library className="h-4 w-4 text-[var(--accent-blue)]" />
                    <h2 className="text-base font-semibold text-[var(--text-primary)]">
                      {t.fullCatalog}
                    </h2>
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">
                    {BOOKS_CATALOG.length} {t.booksCount}
                  </span>
                </div>
                {renderGrid(BOOKS_CATALOG.slice(0, visibleLimit))}
                {visibleLimit < BOOKS_CATALOG.length && (
                  <div className="flex justify-center pt-2">
                    <button
                      type="button"
                      onClick={() => setVisibleLimit((v) => v + 12)}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] hover:border-[var(--accent-blue)]/40 transition-colors"
                    >
                      {t.showMore} ({BOOKS_CATALOG.length - visibleLimit})
                    </button>
                  </div>
                )}
              </section>
            </div>
          )}

          {/* Honest Copyright & Source Attribution */}
          <footer className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/70 px-4 py-3 text-[11px] leading-relaxed text-[var(--text-muted)]">
            {t.copyrightFooter}
          </footer>
        </>
      )}
        </>
      )}

      {/* Digital Book Reader Overlay */}
      {activeBook && activeUserId && (
        <BookReader
          key={activeBook.id}
          book={activeBook}
          userId={activeUserId}
          isGuest={isGuest}
          targetLanguage={targetLanguage}
          language={language}
          initialProgress={progressMap.get(activeBook.id)}
          isFavorite={favoriteIds.has(activeBook.id)}
          vocabularyItems={vocabItems}
          onToggleFavorite={handleToggleFavorite}
          onClose={() => setActiveBook(null)}
        />
      )}

      {/* Book License Info Modal */}
      {licenseBook && (
        <BookLicenseModal
          book={licenseBook}
          language={language}
          onClose={() => setLicenseBook(null)}
        />
      )}
    </div>
  );
};
