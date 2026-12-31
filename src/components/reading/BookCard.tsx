import React from 'react';
import { BookOpen, Clock, Heart, Info } from 'lucide-react';
import { BookMetadata, ReadingProgressRecord } from '../../types/reading.ts';
import { BookCover } from './BookCover.tsx';

interface BookCardProps {
  book: BookMetadata;
  language: 'pt' | 'en' | 'es';
  isFavorite: boolean;
  progress?: ReadingProgressRecord;
  onOpenBook: (book: BookMetadata) => void;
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

const LEVEL_BADGE_STYLES: Record<BookMetadata['level'], string> = {
  A1: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  A2: 'bg-teal-500/15 text-teal-400 border-teal-500/30',
  B1: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
  B2: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
  C1: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
  C2: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
};

const CTA = {
  pt: {
    start: 'Ler livro',
    continue: 'Continuar',
    reread: 'Reler',
    chapters: 'capítulos',
    min: 'min',
    favorite: 'Favoritar',
    unfavorite: 'Remover dos favoritos',
    info: 'Direitos e fonte',
    done: 'Concluído',
  },
  en: {
    start: 'Start reading',
    continue: 'Continue',
    reread: 'Read again',
    chapters: 'chapters',
    min: 'min',
    favorite: 'Favorite',
    unfavorite: 'Remove favorite',
    info: 'Source & license',
    done: 'Completed',
  },
  es: {
    start: 'Leer libro',
    continue: 'Continuar',
    reread: 'Releer',
    chapters: 'capítulos',
    min: 'min',
    favorite: 'Favorito',
    unfavorite: 'Quitar favorito',
    info: 'Fuente y licencia',
    done: 'Completado',
  },
};

export const BookCard: React.FC<BookCardProps> = ({
  book,
  language,
  isFavorite,
  progress,
  onOpenBook,
  onToggleFavorite,
  onShowLicense,
}) => {
  const t = CTA[language];
  const hasProgress = Boolean(progress && (progress.percentComplete > 0 || progress.chapterIndex > 0));
  const isCompleted = Boolean(progress?.completed);

  return (
    <article className="group relative flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 transition-all duration-200 hover:border-[var(--accent-blue)]/45 hover:bg-[var(--bg-surface-hover)]">
      <div className="flex gap-3.5">
        <button
          type="button"
          onClick={() => onOpenBook(book)}
          className="w-[88px] sm:w-[96px] shrink-0 focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)] rounded-xl transition-transform duration-200 group-hover:-translate-y-0.5"
          aria-label={book.title}
        >
          <BookCover book={book} size="md" />
        </button>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${LEVEL_BADGE_STYLES[book.level]}`}
              >
                {book.level}
              </span>
              <span className="text-[10px] font-medium text-[var(--text-muted)]">
                {GENRE_LABELS[language][book.genre]}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onShowLicense(book)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors"
                title={t.info}
                aria-label={t.info}
              >
                <Info className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onToggleFavorite(book)}
                className={`rounded-lg p-1 transition-colors ${
                  isFavorite
                    ? 'text-rose-400 hover:bg-rose-500/10'
                    : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-rose-400'
                }`}
                title={isFavorite ? t.unfavorite : t.favorite}
                aria-label={isFavorite ? t.unfavorite : t.favorite}
              >
                <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenBook(book)}
            className="mt-1.5 text-left focus:outline-none"
          >
            <h3 className="text-sm font-semibold leading-snug text-[var(--text-primary)] line-clamp-2 group-hover:text-[var(--accent-blue)] transition-colors">
              {book.title}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)] truncate">
              {book.author} · {book.year}
            </p>
          </button>

          <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] line-clamp-2">
            {book.description[language]}
          </p>

          <div className="mt-auto pt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {book.estimatedMinutes} {t.min}
            </span>
            {progress?.totalChapters && progress.totalChapters > 1 && (
              <span className="inline-flex items-center gap-1">
                <BookOpen className="h-3 w-3" />
                {progress.totalChapters} {t.chapters}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Progress bar if started */}
      {hasProgress && progress && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-[10px] mb-1">
            <span className="text-[var(--text-secondary)] truncate max-w-[75%]">
              {isCompleted ? t.done : progress.chapterTitle || `Cap. ${progress.chapterIndex + 1}`}
            </span>
            <span className="font-semibold text-[var(--accent-blue)]">
              {isCompleted ? '100%' : `${progress.percentComplete}%`}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-purple)] transition-all duration-300"
              style={{ width: `${isCompleted ? 100 : Math.max(4, progress.percentComplete)}%` }}
            />
          </div>
        </div>
      )}

      {/* Action button */}
      <div className="mt-3 pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
        <span className="text-[10px] text-[var(--text-muted)] truncate">
          {book.license.textSource}
        </span>
        <button
          type="button"
          onClick={() => onOpenBook(book)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[var(--accent-blue)] to-[var(--accent-purple)] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:opacity-95 active:scale-[0.98] transition-all shrink-0"
        >
          <BookOpen className="h-3.5 w-3.5" />
          {isCompleted ? t.reread : hasProgress ? t.continue : t.start}
        </button>
      </div>
    </article>
  );
};
