import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  Compass,
  Library,
  MessageSquare,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useI18n } from '../contexts/I18nContext.tsx';
import { BOOKS_BY_ID, BOOKS_CATALOG } from '../data/booksCatalog.ts';
import {
  computeMatchScore,
  fetchDiscoverProfiles,
  fetchPublicProfileById,
} from '../firebase/profileService.ts';
import {
  subscribeReadingFavorites,
  subscribeReadingProgress,
  subscribeVocabulary,
  toggleReadingFavorite,
} from '../firebase/readingService.ts';
import {
  classifySocialError,
  getOrCreateConversation,
  subscribeToConversations,
} from '../firebase/socialService.ts';
import { resolveProfileTargetLanguage } from '../services/readingApi.ts';
import {
  BookMetadata,
  CefrLevel,
  ReadingProgressRecord,
  VocabularyItemRecord,
} from '../types/reading.ts';
import { AppRoute, Conversation, PublicProfile } from '../types/user.ts';
import {
  formatConversationTimestamp,
  getCountryFlag,
  isUserOnline,
} from '../utils/countries.ts';
import { formatUsernameDisplay } from '../utils/username.ts';
import { getLanguageDisplayLabel } from '../utils/languages.ts';
import {
  getGuestFavoriteIds,
  getGuestReadingProgressList,
  getGuestVocabulary,
  GUEST_USER_ID,
  subscribeGuestData,
  toggleGuestFavorite,
} from '../utils/guestStorage.ts';
import { GuestAccountPrompt } from '../components/guest/GuestAccountPrompt.tsx';
import { Reveal } from '../components/common/Reveal.tsx';
import { Toast } from '../components/common/Toast.tsx';
import { UserAvatar } from '../components/common/UserAvatar.tsx';
import { ReadingNavTab } from '../components/layout/AppShell.tsx';
import { BookCard } from '../components/reading/BookCard.tsx';
import { BookCover } from '../components/reading/BookCover.tsx';
import { BookLicenseModal } from '../components/reading/BookLicenseModal.tsx';
import { BookReader } from '../components/reading/BookReader.tsx';

const READING_IMG = '/src/assets/images/reading_editorial_desk_1797868263940.jpg';

interface HomePageProps {
  onOpenConversation: (
    conversationId: string,
    partner: PublicProfile,
    conversation?: Conversation,
  ) => void;
  onNavigate: (route: AppRoute) => void;
  onOpenReadingTab: (tab: ReadingNavTab) => void;
}

export function HomePage({
  onOpenConversation,
  onNavigate,
  onOpenReadingTab,
}: HomePageProps) {
  const { user, profile, isGuest, guestProfile } = useAuth();
  const { t, language } = useI18n();
  const uid = isGuest ? GUEST_USER_ID : (user?.uid ?? '');

  const [readImgFailed, setReadImgFailed] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Reading-First state (Firestore for registered users, localStorage for guests)
  const [progressList, setProgressList] = useState<ReadingProgressRecord[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [vocabItems, setVocabItems] = useState<VocabularyItemRecord[]>([]);
  const [activeBook, setActiveBook] = useState<BookMetadata | null>(null);
  const [licenseBook, setLicenseBook] = useState<BookMetadata | null>(null);
  const [showcaseTab, setShowcaseTab] = useState<'popular' | 'new'>('popular');

  // Complementary Social state
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [partnerMap, setPartnerMap] = useState<Record<string, PublicProfile>>({});
  const [suggestions, setSuggestions] = useState<PublicProfile[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(true);
  const fetchedPartnerIdsRef = useRef<Set<string>>(new Set());

  const currentLevel: CefrLevel =
    ((isGuest ? guestProfile?.englishLevel : profile?.englishLevel) as CefrLevel) || 'A1';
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
      setConversations([]);
      setSuggestions([]);
      setLoadingSuggestions(false);
      return subscribeGuestData(syncLocal);
    }
    if (!uid) return;
    const unsubProgress = subscribeReadingProgress(uid, setProgressList);
    const unsubFavs = subscribeReadingFavorites(uid, setFavoriteIds);
    const unsubVocab = subscribeVocabulary(uid, setVocabItems);
    const unsubConvs = subscribeToConversations(uid, (list) => {
      setConversations(list.slice(0, 3));
    });
    return () => {
      unsubProgress();
      unsubFavs();
      unsubVocab();
      unsubConvs();
    };
  }, [isGuest, uid]);

  useEffect(() => {
    if (isGuest || !uid || conversations.length === 0) return;
    const missing = conversations
      .map((c) => (c.userOneId === uid ? c.userTwoId : c.userOneId))
      .filter((id) => !partnerMap[id] && !fetchedPartnerIdsRef.current.has(id));
    if (missing.length === 0) return;
    missing.forEach((id) => fetchedPartnerIdsRef.current.add(id));
    void Promise.all(missing.map((id) => fetchPublicProfileById(id))).then((res) => {
      setPartnerMap((prev) => {
        const next = { ...prev };
        res.forEach((p) => {
          if (p) next[p.userId] = p;
        });
        return next;
      });
    });
  }, [conversations, partnerMap, uid]);

  useEffect(() => {
    if (isGuest || !uid) return;
    let active = true;
    setLoadingSuggestions(true);
    void fetchDiscoverProfiles(uid)
      .then((list) => {
        if (!active) return;
        const ranked = profile
          ? [...list].sort(
              (a, b) => computeMatchScore(profile, b) - computeMatchScore(profile, a),
            )
          : list;
        setSuggestions(ranked.slice(0, 3));
      })
      .finally(() => {
        if (active) setLoadingSuggestions(false);
      });
    return () => {
      active = false;
    };
  }, [isGuest, profile, uid]);

  const progressMap = useMemo(() => {
    const map = new Map<string, ReadingProgressRecord>();
    for (const item of progressList) {
      map.set(item.bookId, item);
    }
    return map;
  }, [progressList]);

  const inProgressRecords = useMemo(
    () => progressList.filter((p) => !p.completed && BOOKS_BY_ID.has(p.bookId)),
    [progressList],
  );

  const completedCount = useMemo(
    () => progressList.filter((p) => p.completed).length,
    [progressList],
  );

  const continueRecord = inProgressRecords[0] ?? null;
  const continueBook = continueRecord ? BOOKS_BY_ID.get(continueRecord.bookId) ?? null : null;

  const recommendedBooks = useMemo(
    () => BOOKS_CATALOG.filter((b) => b.level === currentLevel).slice(0, 3),
    [currentLevel],
  );

  const popularBooks = useMemo(
    () => BOOKS_CATALOG.filter((b) => b.popular).slice(0, 3),
    [],
  );

  // Fresh discovery picks across levels (books not already shown in Popular or Recommended)
  const newPickBooks = useMemo(() => {
    const takenIds = new Set([
      ...recommendedBooks.map((b) => b.id),
      ...popularBooks.map((b) => b.id),
    ]);
    const pool = BOOKS_CATALOG.filter((b) => !takenIds.has(b.id));
    const picks: BookMetadata[] = [];
    const seenLevels = new Set<CefrLevel>();
    for (const book of pool) {
      if (!seenLevels.has(book.level)) {
        picks.push(book);
        seenLevels.add(book.level);
      }
      if (picks.length === 3) break;
    }
    if (picks.length < 3) {
      for (const book of pool) {
        if (!picks.some((p) => p.id === book.id)) picks.push(book);
        if (picks.length === 3) break;
      }
    }
    return picks;
  }, [recommendedBooks, popularBooks]);

  const recentVocab = useMemo(() => vocabItems.slice(0, 4), [vocabItems]);
  const recentItems = useMemo(() => conversations.slice(0, 3), [conversations]);

  const availabilityText = isGuest
    ? language === 'pt'
      ? 'Visitante local'
      : language === 'es'
        ? 'Visitante local'
        : 'Local guest'
    : profile?.availability === 'busy'
      ? t.home.availabilityBusy
      : profile?.availability === 'away'
        ? t.home.availabilityAway
        : t.home.availabilityOpen;

  const handleToggleFavorite = (book: BookMetadata) => {
    if (isGuest) {
      toggleGuestFavorite(book.id);
      return;
    }
    if (!uid) return;
    const current = favoriteIds.has(book.id);
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (current) next.delete(book.id);
      else next.add(book.id);
      return next;
    });
    void toggleReadingFavorite(uid, book.id, current).catch(() => {
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (current) next.add(book.id);
        else next.delete(book.id);
        return next;
      });
    });
  };

  const handleOpenChat = async (partner: PublicProfile) => {
    if (isGuest || !uid) return;
    try {
      const conv = await getOrCreateConversation(uid, partner.userId);
      onOpenConversation(conv.conversationId, partner, conv);
    } catch (err) {
      const code = classifySocialError(err);
      setToast({
        type: 'error',
        text:
          code === 'permission_denied'
            ? t.discover.actionPermissionError
            : t.auth.errorGeneric,
      });
    }
  };

  return (
    <div className="space-y-9">
      {/* Clean Brand Header — Read. Learn. Connect. */}
      <header className="flex flex-wrap items-baseline justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-navy-700/70">
        <div className="space-y-0.5 min-w-0">
          <h1 className="hidden md:block font-display text-2xl sm:text-3xl font-bold tracking-tight zunora-text-gradient leading-tight">
            Zunora
          </h1>
          <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
            {t.home.tagline}
          </p>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          <span className="font-mono font-medium text-[#315BDB] dark:text-[#9565F5]">
            {currentLevel}
          </span>
          <span aria-hidden="true"> · </span>
          <span>{t.levels[currentLevel]}</span>
          <span aria-hidden="true"> · </span>
          <span>{availabilityText}</span>
        </p>
      </header>

      {/* Primary Reading-First Hero (single dominant focal anchor) */}
      <section className="rounded-2xl overflow-hidden border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900">
        {continueBook && continueRecord ? (
          <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
            <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <p className="text-xs font-medium text-[#315BDB] dark:text-[#9565F5]">
                  {t.home.continueReadingTitle}
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono">{continueBook.level}</span>
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
                  {continueBook.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-lg">
                  {continueBook.author}
                  <span aria-hidden="true"> · </span>
                  {continueRecord.chapterTitle || `Cap. ${continueRecord.chapterIndex + 1}`}
                </p>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5 max-w-md">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{t.home.progressTitle}</span>
                    <span className="font-mono font-medium text-[#315BDB] dark:text-[#9565F5]">
                      {continueRecord.percentComplete}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-navy-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#426BFF] to-[#713CEB] transition-all duration-300"
                      style={{ width: `${Math.max(4, continueRecord.percentComplete)}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveBook(continueBook)}
                    className="zunora-btn-primary h-11 px-5 rounded-xl text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>{t.home.resumeBook}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenReadingTab('library')}
                    className="h-11 px-4 rounded-xl border border-slate-200 dark:border-navy-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-navy-800 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{t.home.exploreLibrary}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="md:col-span-5 relative bg-gradient-to-br from-[#0F172A] via-[#101B3A] to-[#713CEB]/25 p-6 sm:p-8 flex items-center justify-center">
              <button
                type="button"
                onClick={() => setActiveBook(continueBook)}
                className="block shrink-0 w-36 sm:w-44 transition-transform duration-200 hover:-translate-y-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#9565F5] rounded-xl cursor-pointer shadow-2xl"
                aria-label={continueBook.title}
              >
                <BookCover
                  key={continueBook.id}
                  book={continueBook}
                  size="md"
                  priority
                  className="w-full"
                />
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
            <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <p className="text-xs font-medium text-[#315BDB] dark:text-[#9565F5]">
                  {t.home.tagline}
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono">A1 — C2</span>
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
                  {t.home.heroTitle}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-lg">
                  {t.home.heroSubtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onOpenReadingTab('library')}
                  className="zunora-btn-primary h-11 px-5 rounded-xl text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Library className="w-4 h-4" />
                  <span>{t.home.exploreLibrary}</span>
                </button>
                {recommendedBooks[0] && (
                  <button
                    type="button"
                    onClick={() => setActiveBook(recommendedBooks[0])}
                    className="h-11 px-4 rounded-xl border border-slate-200 dark:border-navy-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-navy-800 transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span>{t.home.startReadingCta}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="md:col-span-5 relative min-h-[190px] bg-gradient-to-br from-[#101B3A] to-[#090D18] overflow-hidden">
              {!readImgFailed && (
                <img
                  src={READING_IMG}
                  alt="Open hardcover book on a calm study desk"
                  referrerPolicy="no-referrer"
                  onError={() => setReadImgFailed(true)}
                  className="w-full h-full object-cover object-center md:absolute md:inset-0"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#090D18]/80 via-[#101B3A]/20 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs text-indigo-100/90 tabular-nums">
                <span className="font-mono">{BOOKS_CATALOG.length} {t.home.catalogSizeLabel.toLowerCase()}</span>
                <span className="font-mono">A1 — C2</span>
              </div>
            </div>
          </div>
        )}

        {/* Real Reading Progress Row (unboxed hairline dividers) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 divide-x divide-slate-100 dark:divide-navy-800 border-t border-slate-100 dark:border-navy-800 bg-slate-50/50 dark:bg-navy-950/40">
          <button
            type="button"
            onClick={() => onOpenReadingTab('library')}
            className="px-5 py-4 text-left hover:bg-slate-100/60 dark:hover:bg-navy-800/40 transition-colors cursor-pointer"
          >
            <p className="font-mono text-xl font-semibold text-slate-900 dark:text-white tabular-nums">
              {inProgressRecords.length}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {t.home.booksInProgress}
            </p>
          </button>
          <button
            type="button"
            onClick={() => onOpenReadingTab('library')}
            className="px-5 py-4 text-left hover:bg-slate-100/60 dark:hover:bg-navy-800/40 transition-colors cursor-pointer"
          >
            <p className="font-mono text-xl font-semibold text-slate-900 dark:text-white tabular-nums">
              {completedCount}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {t.home.booksCompleted}
            </p>
          </button>
          <button
            type="button"
            onClick={() => onOpenReadingTab('vocabulary')}
            className="px-5 py-4 text-left hover:bg-slate-100/60 dark:hover:bg-navy-800/40 transition-colors cursor-pointer"
          >
            <p className="font-mono text-xl font-semibold text-slate-900 dark:text-white tabular-nums">
              {vocabItems.length}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {t.home.savedWordsLabel}
            </p>
          </button>
          <button
            type="button"
            onClick={() => onOpenReadingTab('library')}
            className="px-5 py-4 text-left hover:bg-slate-100/60 dark:hover:bg-navy-800/40 transition-colors cursor-pointer"
          >
            <p className="font-mono text-xl font-semibold text-slate-900 dark:text-white tabular-nums">
              {favoriteIds.size}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              {t.home.favoritesLabel}
            </p>
          </button>
        </div>
      </section>

      {/* Recommended Books for User's Level */}
      <Reveal>
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Sparkles className="w-[18px] h-[18px] text-[#315BDB] dark:text-[#9565F5] shrink-0" />
              <h2 className="font-display text-base sm:text-lg font-semibold text-slate-900 dark:text-white truncate">
                {t.home.recommendedTitle}
                <span aria-hidden="true" className="text-slate-400 font-normal"> · </span>
                <span className="font-mono text-sm text-[#315BDB] dark:text-[#9565F5]">
                  {currentLevel}
                </span>
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenReadingTab('library')}
              className="text-xs font-medium text-[#315BDB] dark:text-[#9565F5] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{t.home.exploreAll}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {recommendedBooks.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                language={language}
                isFavorite={favoriteIds.has(book.id)}
                progress={progressMap.get(book.id)}
                onOpenBook={setActiveBook}
                onToggleFavorite={handleToggleFavorite}
                onShowLicense={setLicenseBook}
              />
            ))}
          </div>
        </section>
      </Reveal>

      {/* Popular Classics & New Discovery Picks */}
      <Reveal delayMs={60}>
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label={t.home.popularTitle}
              className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-navy-900 border border-slate-200/80 dark:border-navy-700/80"
            >
              <button
                type="button"
                role="tab"
                aria-selected={showcaseTab === 'popular'}
                onClick={() => setShowcaseTab('popular')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showcaseTab === 'popular'
                    ? 'bg-white dark:bg-navy-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5 text-[#315BDB] dark:text-[#9565F5]" />
                <span>{t.home.popularTitle}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={showcaseTab === 'new'}
                onClick={() => setShowcaseTab('new')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showcaseTab === 'new'
                    ? 'bg-white dark:bg-navy-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 text-[#315BDB] dark:text-[#9565F5]" />
                <span>{t.home.newPicksTitle}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onOpenReadingTab('library')}
              className="text-xs font-medium text-[#315BDB] dark:text-[#9565F5] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{t.home.openLibrary}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {(showcaseTab === 'popular' ? popularBooks : newPickBooks).map((book) => (
              <BookCard
                key={book.id}
                book={book}
                language={language}
                isFavorite={favoriteIds.has(book.id)}
                progress={progressMap.get(book.id)}
                onOpenBook={setActiveBook}
                onToggleFavorite={handleToggleFavorite}
                onShowLicense={setLicenseBook}
              />
            ))}
          </div>
        </section>
      </Reveal>

      {/* Priority #2: My Vocabulary Snapshot */}
      <Reveal delayMs={90}>
        <section className="rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Bookmark className="w-[18px] h-[18px] text-[#315BDB] dark:text-[#9565F5] shrink-0" />
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                {t.home.vocabularyTitle}
              </h2>
              {vocabItems.length > 0 && (
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {vocabItems.length}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => onOpenReadingTab('vocabulary')}
              className="text-xs font-medium text-[#315BDB] dark:text-[#9565F5] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{t.home.viewVocabulary}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentVocab.length === 0 ? (
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl">
              {t.home.vocabularyEmpty}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {recentVocab.map((item) => (
                <button
                  key={item.vocabId}
                  type="button"
                  onClick={() => onOpenReadingTab('vocabulary')}
                  className="rounded-xl border border-slate-200/80 dark:border-navy-700/70 bg-slate-50/70 dark:bg-navy-950/50 p-3.5 text-left hover:border-[#426BFF]/40 transition-colors cursor-pointer space-y-1 min-w-0"
                >
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {item.word}
                  </p>
                  <p className="text-xs text-[#315BDB] dark:text-[#9565F5] truncate">
                    {item.translation}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {item.bookTitle}
                  </p>
                </button>
              ))}
            </div>
          )}
        </section>
      </Reveal>

      {/* Complementary Priorities #3 & #4 (& #5 Helper IA note): Community + Conversations */}
      <Reveal delayMs={120}>
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Community */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <Compass className="w-[18px] h-[18px] text-[#315BDB] dark:text-[#9565F5] shrink-0" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                  {t.home.communityTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('discover')}
                className="text-xs font-medium text-[#315BDB] dark:text-[#9565F5] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.home.openCommunity}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {isGuest && (
              <GuestAccountPrompt
                compact
                title={
                  language === 'pt'
                    ? 'Comunidade e amigos'
                    : language === 'es'
                      ? 'Comunidad y amigos'
                      : 'Community & friends'
                }
                description={
                  language === 'pt'
                    ? 'Crie uma conta Google para descobrir outros leitores e adicionar amigos.'
                    : language === 'es'
                      ? 'Crea una cuenta Google para descubrir lectores y añadir amigos.'
                      : 'Create a Google account to discover readers and add friends.'
                }
              />
            )}

            {!isGuest && loadingSuggestions && (
              <div className="space-y-3 py-2">
                {[0, 1].map((idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-navy-800 animate-skeleton" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-28 rounded bg-slate-100 dark:bg-navy-800 animate-skeleton" />
                      <div className="h-2.5 w-20 rounded bg-slate-100 dark:bg-navy-800/80 animate-skeleton" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!isGuest && !loadingSuggestions && suggestions.length === 0 && (
              <div className="flex-1 flex flex-col justify-center py-4 space-y-1">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {t.home.suggestionsEmpty}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t.home.suggestionsHint}
                </p>
              </div>
            )}

            {!isGuest && !loadingSuggestions && suggestions.length > 0 && (
              <div className="divide-y divide-slate-100 dark:divide-navy-800">
                {suggestions.map((person) => (
                  <button
                    key={person.userId}
                    type="button"
                    onClick={() => void handleOpenChat(person)}
                    className="w-full py-3 flex items-center gap-3 text-left hover:bg-slate-50/70 dark:hover:bg-navy-850/60 -mx-2 px-2 rounded-xl transition-colors cursor-pointer"
                  >
                    <UserAvatar
                      name={person.displayName}
                      userId={person.userId}
                      photoURL={person.photoURL}
                      hasCustomAvatar={person.hasCustomAvatar}
                      avatarUpdatedAt={person.avatarUpdatedAt}
                      isOnline={isUserOnline(person.lastSeenAt, person.showOnlineStatus)}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {person.displayName} {person.country && getCountryFlag(person.country)}
                      </p>
                      {person.username && (
                        <p className="font-mono text-[11px] text-[#315BDB]/90 dark:text-[#9565F5]/90 truncate">
                          {formatUsernameDisplay(person.username)}
                        </p>
                      )}
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {getLanguageDisplayLabel(person.nativeLanguage)} ·{' '}
                        <span className="font-mono text-[#315BDB] dark:text-[#9565F5]">
                          {person.englishLevel}
                        </span>
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Recent Conversations + Helper IA note */}
          <div className="lg:col-span-6 rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <MessageSquare className="w-[18px] h-[18px] text-[#315BDB] dark:text-[#9565F5] shrink-0" />
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                  {t.home.recentConversationsTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('conversation')}
                className="text-xs font-medium text-[#315BDB] dark:text-[#9565F5] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.home.openConversations}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {isGuest ? (
              <GuestAccountPrompt
                compact
                title={
                  language === 'pt'
                    ? 'Conversas e Helper de IA'
                    : language === 'es'
                      ? 'Conversaciones y Helper de IA'
                      : 'Conversations & AI Helper'
                }
                description={
                  language === 'pt'
                    ? 'Conecte uma conta Google para enviar mensagens e salvar seu progresso em qualquer dispositivo.'
                    : language === 'es'
                      ? 'Conecta una cuenta Google para chatear y sincronizar tu progreso entre dispositivos.'
                      : 'Connect a Google account to chat and sync your progress across devices.'
                }
              />
            ) : recentItems.length === 0 ? (
              <div className="flex-1 flex flex-col justify-center py-4 space-y-1">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {t.home.recentConversationsEmpty}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t.home.recentConversationsHint}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-navy-800">
                {recentItems.map((conv) => {
                  const partnerId = conv.userOneId === uid ? conv.userTwoId : conv.userOneId;
                  const partner = partnerMap[partnerId];
                  const unread =
                    conv.userOneId === uid ? conv.userOneUnread : conv.userTwoUnread;
                  const preview =
                    conv.lastMessageType === 'audio'
                      ? t.home.audioPreview
                      : conv.lastMessageType === 'deleted'
                        ? t.home.deletedPreview
                        : conv.lastMessageText || '—';

                  return (
                    <button
                      key={conv.conversationId}
                      type="button"
                      onClick={() => partner && onOpenConversation(conv.conversationId, partner)}
                      className="w-full py-3 flex items-center gap-3.5 text-left hover:bg-slate-50/70 dark:hover:bg-navy-850/60 -mx-2 px-2 rounded-xl transition-colors cursor-pointer"
                    >
                      <UserAvatar
                        name={partner?.displayName || '...'}
                        userId={partnerId}
                        photoURL={partner?.photoURL}
                        hasCustomAvatar={partner?.hasCustomAvatar}
                        avatarUpdatedAt={partner?.avatarUpdatedAt}
                        isOnline={isUserOnline(partner?.lastSeenAt, partner?.showOnlineStatus)}
                        size="sm"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {partner?.displayName || '...'}{' '}
                            {partner?.country && getCountryFlag(partner.country)}
                          </span>
                          <span className="text-[11px] text-slate-400 tabular-nums shrink-0">
                            {formatConversationTimestamp(conv.lastMessageAt, language)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {conv.lastMessageSenderId === uid && conv.lastMessageType !== 'none'
                              ? `${t.home.youPrefix}: ${preview}`
                              : preview}
                          </span>
                          {unread > 0 && (
                            <span className="min-w-[18px] h-[18px] px-1.5 rounded-full bg-gradient-to-r from-[#315BDB] to-[#713CEB] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums shrink-0 shadow-sm">
                              {unread}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <p className="mt-auto pt-3 border-t border-slate-100 dark:border-navy-800 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {t.home.helperNote}
            </p>
          </div>
        </section>
      </Reveal>

      {/* Fullscreen Book Reader (direct launch from Home) */}
      {activeBook && uid && (
        <BookReader
          key={activeBook.id}
          book={activeBook}
          userId={uid}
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

      <Toast
        message={toast?.text ?? null}
        type={toast?.type ?? 'success'}
        onDismiss={() => setToast(null)}
      />
    </div>
  );
}
