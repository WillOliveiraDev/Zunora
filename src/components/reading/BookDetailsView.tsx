import React, { useEffect } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Heart,
  Info,
} from 'lucide-react';
import { BookMetadata, ReadingProgressRecord } from '../../types/reading.ts';
import { BookCover } from './BookCover.tsx';

interface BookDetailsViewProps {
  book: BookMetadata;
  language: 'pt' | 'en' | 'es';
  isFavorite: boolean;
  progress?: ReadingProgressRecord;
  backLabel?: string;
  onBack: () => void;
  onStartReading: (book: BookMetadata) => void;
  onToggleFavorite: (book: BookMetadata) => void;
  onShowLicense: (book: BookMetadata) => void;
}

const GENRE_LABELS: Record<'pt' | 'en' | 'es', Record<BookMetadata['genre'], string>> = {
  pt: {
    fable: 'Fábula',
    fairy_tale: 'Conto de Fadas',
    children: 'Infantil',
    poetry: 'Poesia',
    fantasy: 'Fantasia',
    adventure: 'Aventura',
    classic: 'Clássico',
    mystery: 'Mistério',
    sci_fi: 'Ficção Científica',
    gothic: 'Gótico',
    romance: 'Romance',
    philosophy: 'Filosofia',
  },
  en: {
    fable: 'Fable',
    fairy_tale: 'Fairy Tale',
    children: 'Children’s',
    poetry: 'Poetry',
    fantasy: 'Fantasy',
    adventure: 'Adventure',
    classic: 'Classic',
    mystery: 'Mystery',
    sci_fi: 'Sci-Fi',
    gothic: 'Gothic',
    romance: 'Romance',
    philosophy: 'Philosophy',
  },
  es: {
    fable: 'Fábula',
    fairy_tale: 'Cuento',
    children: 'Infantil',
    poetry: 'Poesía',
    fantasy: 'Fantasía',
    adventure: 'Aventura',
    classic: 'Clásico',
    mystery: 'Misterio',
    sci_fi: 'Ciencia Ficción',
    gothic: 'Gótico',
    romance: 'Romance',
    philosophy: 'Filosofía',
  },
};

const LEVEL_ACCENT_TEXT: Record<BookMetadata['level'], string> = {
  A1: 'text-emerald-600 dark:text-emerald-400',
  A2: 'text-teal-600 dark:text-teal-400',
  B1: 'text-sky-600 dark:text-sky-400',
  B2: 'text-blue-600 dark:text-blue-400',
  C1: 'text-indigo-600 dark:text-indigo-400',
  C2: 'text-purple-600 dark:text-purple-400',
};

const COPY = {
  pt: {
    back: 'Voltar para biblioteca',
    startReading: 'Começar leitura',
    synopsis: 'Sinopse',
    readingLevelNote: 'Sobre o nível',
    englishLevel: 'Nível de inglês',
    genre: 'Categoria',
    year: 'Publicação',
    readingTime: 'Tempo estimado',
    length: 'Extensão',
    source: 'Fonte',
    minutes: 'min',
    favorite: 'Favoritar',
    favorited: 'Salvo nos favoritos',
    license: 'Fonte e licença',
    progress: 'Progresso atual',
    completed: 'Concluído',
    chapter: 'Cap.',
  },
  en: {
    back: 'Back to library',
    startReading: 'Start reading',
    synopsis: 'Synopsis',
    readingLevelNote: 'Reading level note',
    englishLevel: 'English level',
    genre: 'Category',
    year: 'Published',
    readingTime: 'Estimated time',
    length: 'Length',
    source: 'Source',
    minutes: 'min',
    favorite: 'Favorite',
    favorited: 'Saved to favorites',
    license: 'Source & license',
    progress: 'Current progress',
    completed: 'Completed',
    chapter: 'Ch.',
  },
  es: {
    back: 'Volver a la biblioteca',
    startReading: 'Comenzar lectura',
    synopsis: 'Sinopsis',
    readingLevelNote: 'Sobre el nivel',
    englishLevel: 'Nivel de inglés',
    genre: 'Categoría',
    year: 'Publicación',
    readingTime: 'Tiempo estimado',
    length: 'Extensión',
    source: 'Fuente',
    minutes: 'min',
    favorite: 'Favorito',
    favorited: 'Guardado en favoritos',
    license: 'Fuente y licencia',
    progress: 'Progreso actual',
    completed: 'Completado',
    chapter: 'Cap.',
  },
};

export const BookDetailsView: React.FC<BookDetailsViewProps> = ({
  book,
  language,
  isFavorite,
  progress,
  backLabel,
  onBack,
  onStartReading,
  onToggleFavorite,
  onShowLicense,
}) => {
  const t = COPY[language];
  const hasProgress = Boolean(
    progress && (progress.percentComplete > 0 || progress.chapterIndex > 0),
  );
  const isCompleted = Boolean(progress?.completed);
  const progressPercent = isCompleted ? 100 : Math.max(0, progress?.percentComplete ?? 0);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [book.id]);

  return (
    <div className="mx-auto w-full max-w-5xl pb-12 animate-[ineng-page-enter_220ms_cubic-bezier(0.16,1,0.3,1)]">
      {/* Top back bar */}
      <div className="mb-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg px-2 py-1.5 -ml-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span>{backLabel || t.back}</span>
        </button>

        <button
          type="button"
          onClick={() => onShowLicense(book)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] whitespace-nowrap shrink-0"
        >
          <Info className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">{t.license}</span>
        </button>
      </div>

      {/* Main editorial book detail surface */}
      <section className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 lg:p-10">
        {/* Subtle atmospheric tint inspired by the book cover palette */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full opacity-[0.12] blur-3xl"
          style={{ backgroundColor: book.coverPalette.accent }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -right-20 h-72 w-72 rounded-full opacity-[0.09] blur-3xl"
          style={{ backgroundColor: 'var(--accent-purple)' }}
        />

        <div className="relative grid gap-8 md:grid-cols-[220px_1fr] lg:grid-cols-[260px_1fr] md:gap-10 items-start">
          {/* Book cover column */}
          <div className="mx-auto w-[190px] sm:w-[220px] md:w-full max-w-[260px]">
            <BookCover book={book} size="lg" priority className="shadow-xl" />
          </div>

          {/* Book information column */}
          <div className="min-w-0 flex flex-col">
            {/* Unboxed metadata kicker */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[var(--text-muted)]">
              <span className={`font-semibold tracking-wide ${LEVEL_ACCENT_TEXT[book.level]}`}>
                {book.level}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-[var(--text-secondary)]">
                {GENRE_LABELS[language][book.genre]}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{book.year}</span>
            </div>

            {/* Title & author */}
            <h1 className="mt-3 text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight leading-tight text-[var(--text-primary)]">
              {book.title}
            </h1>
            <p className="mt-2 text-base font-medium text-[var(--text-secondary)]">
              {book.author}
            </p>

            {/* Primary CTA + Favorite */}
            <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                type="button"
                onClick={() => onStartReading(book)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-purple)] px-7 py-3 text-sm font-semibold text-white shadow-md hover:opacity-95 active:scale-[0.99] transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--accent-blue)] focus-visible:ring-offset-[var(--bg-surface)] whitespace-nowrap"
              >
                <BookOpen className="h-4 w-4 shrink-0" />
                <span>{t.startReading}</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleFavorite(book)}
                className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-5 py-3 text-sm font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] whitespace-nowrap ${
                  isFavorite
                    ? 'border-rose-500/35 bg-rose-500/10 text-rose-500 dark:text-rose-400 hover:bg-rose-500/15'
                    : 'border-[var(--border-subtle)] bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
                }`}
              >
                <Heart className={`h-4 w-4 shrink-0 ${isFavorite ? 'fill-current' : ''}`} />
                <span>{isFavorite ? t.favorited : t.favorite}</span>
              </button>
            </div>

            {/* Existing progress bar if user already started this book */}
            {hasProgress && progress && (
              <div className="mt-6 max-w-md">
                <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[var(--text-muted)] truncate">
                    {t.progress}:{' '}
                    <span className="text-[var(--text-secondary)] font-medium">
                      {isCompleted
                        ? t.completed
                        : progress.chapterTitle || `${t.chapter} ${progress.chapterIndex + 1}`}
                    </span>
                  </span>
                  <span className="font-semibold tabular-nums text-[var(--accent-blue)] shrink-0">
                    {progressPercent}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-purple)] transition-all duration-300"
                    style={{ width: `${Math.max(4, progressPercent)}%` }}
                  />
                </div>
              </div>
            )}

            {/* Divider */}
            <div className="my-7 border-t border-[var(--border-subtle)]" />

            {/* Synopsis */}
            <div className="max-w-prose space-y-2">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                {t.synopsis}
              </h2>
              <p className="text-[15px] leading-relaxed text-[var(--text-secondary)]">
                {book.description[language]}
              </p>
              {book.difficultyNote[language] && (
                <p className="pt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                  <span className="font-medium text-[var(--text-secondary)]">
                    {t.readingLevelNote}:{' '}
                  </span>
                  {book.difficultyNote[language]}
                </p>
              )}
            </div>

            {/* Hairline metadata definition list (all real catalog fields) */}
            <dl className="mt-8 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-5 border-t border-[var(--border-subtle)] pt-6 text-sm">
              <div>
                <dt className="text-xs text-[var(--text-muted)]">{t.englishLevel}</dt>
                <dd className={`mt-1 font-semibold tabular-nums ${LEVEL_ACCENT_TEXT[book.level]}`}>
                  {book.level}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-muted)]">{t.genre}</dt>
                <dd className="mt-1 font-medium text-[var(--text-primary)]">
                  {GENRE_LABELS[language][book.genre]}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-muted)]">{t.year}</dt>
                <dd className="mt-1 font-medium tabular-nums text-[var(--text-primary)]">
                  {book.year}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--text-muted)]">{t.readingTime}</dt>
                <dd className="mt-1 font-medium tabular-nums text-[var(--text-primary)]">
                  {book.estimatedMinutes} {t.minutes}
                </dd>
              </div>
              {book.wordCountApprox && (
                <div>
                  <dt className="text-xs text-[var(--text-muted)]">{t.length}</dt>
                  <dd className="mt-1 font-medium tabular-nums text-[var(--text-primary)]">
                    {book.wordCountApprox}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-[var(--text-muted)]">{t.source}</dt>
                <dd className="mt-1 font-medium text-[var(--text-primary)] truncate">
                  {book.license.textSource}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </div>
  );
};
