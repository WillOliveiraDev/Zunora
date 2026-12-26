import React, { useEffect, useRef, useState } from 'react';
import { BookMetadata, CoverMotif } from '../../types/reading.ts';

interface BookCoverProps {
  book: BookMetadata;
  size?: 'sm' | 'md' | 'lg';
  priority?: boolean;
  className?: string;
}

function renderMotif(motif: CoverMotif, accent: string) {
  switch (motif) {
    case 'botanical':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none">
          <circle cx="60" cy="60" r="46" stroke={accent} strokeOpacity="0.18" strokeWidth="1" />
          <path d="M60 100 C60 70 42 52 28 38 C46 38 60 52 60 72 C60 52 74 38 92 38 C78 52 60 70 60 100Z" stroke={accent} strokeOpacity="0.4" strokeWidth="1.2" />
          <path d="M60 22 V102" stroke={accent} strokeOpacity="0.28" strokeWidth="1" />
          <circle cx="60" cy="22" r="3" fill={accent} fillOpacity="0.45" />
        </svg>
      );
    case 'waves':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none">
          <path d="M8 52 Q28 36 48 52 T88 52 T128 52" stroke={accent} strokeOpacity="0.38" strokeWidth="1.4" />
          <path d="M8 66 Q28 50 48 66 T88 66 T128 66" stroke={accent} strokeOpacity="0.26" strokeWidth="1.2" />
          <path d="M8 80 Q28 64 48 80 T88 80 T128 80" stroke={accent} strokeOpacity="0.18" strokeWidth="1" />
          <circle cx="60" cy="30" r="10" stroke={accent} strokeOpacity="0.3" strokeWidth="1.2" />
        </svg>
      );
    case 'celestial':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none">
          <circle cx="60" cy="56" r="38" stroke={accent} strokeOpacity="0.22" strokeWidth="1" strokeDasharray="3 4" />
          <path d="M60 20 L65 44 L88 50 L65 56 L60 80 L55 56 L32 50 L55 44 Z" stroke={accent} strokeOpacity="0.45" strokeWidth="1.2" />
          <circle cx="30" cy="28" r="2" fill={accent} fillOpacity="0.5" />
          <circle cx="92" cy="32" r="1.5" fill={accent} fillOpacity="0.45" />
          <circle cx="88" cy="84" r="2" fill={accent} fillOpacity="0.4" />
        </svg>
      );
    case 'moon':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none">
          <path d="M72 24 A34 34 0 1 0 92 84 A26 26 0 1 1 72 24 Z" stroke={accent} strokeOpacity="0.45" strokeWidth="1.3" fill={accent} fillOpacity="0.08" />
          <circle cx="86" cy="32" r="2" fill={accent} fillOpacity="0.5" />
          <circle cx="96" cy="48" r="1.5" fill={accent} fillOpacity="0.4" />
        </svg>
      );
    case 'compass':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none">
          <circle cx="60" cy="60" r="38" stroke={accent} strokeOpacity="0.26" strokeWidth="1.2" />
          <circle cx="60" cy="60" r="28" stroke={accent} strokeOpacity="0.16" strokeWidth="1" />
          <path d="M60 16 L66 60 L60 104 L54 60 Z" stroke={accent} strokeOpacity="0.45" strokeWidth="1.2" />
          <path d="M16 60 L60 54 L104 60 L60 66 Z" stroke={accent} strokeOpacity="0.28" strokeWidth="1" />
        </svg>
      );
    case 'keyhole':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none">
          <rect x="28" y="20" width="64" height="80" rx="32" stroke={accent} strokeOpacity="0.24" strokeWidth="1.2" />
          <circle cx="60" cy="52" r="10" stroke={accent} strokeOpacity="0.48" strokeWidth="1.4" />
          <path d="M55 60 L50 86 H70 L65 60" stroke={accent} strokeOpacity="0.45" strokeWidth="1.4" />
        </svg>
      );
    case 'lantern':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none">
          <circle cx="60" cy="60" r="34" fill={accent} fillOpacity="0.06" stroke={accent} strokeOpacity="0.18" strokeWidth="1" />
          <rect x="44" y="34" width="32" height="52" rx="8" stroke={accent} strokeOpacity="0.45" strokeWidth="1.3" />
          <path d="M40 34 H80 M44 86 H76 M52 34 C52 24 68 24 68 34" stroke={accent} strokeOpacity="0.4" strokeWidth="1.2" />
          <path d="M60 48 C64 56 64 64 60 70 C56 64 56 56 60 48Z" fill={accent} fillOpacity="0.45" />
        </svg>
      );
    case 'crown':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none">
          <path d="M24 78 L32 42 L50 58 L60 32 L70 58 L88 42 L96 78 Z" stroke={accent} strokeOpacity="0.45" strokeWidth="1.3" fill={accent} fillOpacity="0.07" />
          <path d="M26 86 H94" stroke={accent} strokeOpacity="0.3" strokeWidth="1.2" />
        </svg>
      );
    case 'quill':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none">
          <path d="M28 96 C44 58 68 32 94 20 C84 48 64 74 38 88" stroke={accent} strokeOpacity="0.45" strokeWidth="1.4" fill={accent} fillOpacity="0.08" />
          <path d="M26 98 L72 44" stroke={accent} strokeOpacity="0.32" strokeWidth="1" />
        </svg>
      );
    case 'archway':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none">
          <path d="M26 102 V56 A34 34 0 0 1 94 56 V102" stroke={accent} strokeOpacity="0.42" strokeWidth="1.3" />
          <path d="M38 102 V58 A22 22 0 0 1 82 58 V102" stroke={accent} strokeOpacity="0.22" strokeWidth="1" />
          <path d="M18 102 H102" stroke={accent} strokeOpacity="0.25" strokeWidth="1" />
        </svg>
      );
    case 'prism':
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none">
          <polygon points="60,20 96,86 24,86" stroke={accent} strokeOpacity="0.45" strokeWidth="1.3" fill={accent} fillOpacity="0.06" />
          <polygon points="60,36 82,78 38,78" stroke={accent} strokeOpacity="0.22" strokeWidth="1" />
        </svg>
      );
    case 'feather':
    default:
      return (
        <svg viewBox="0 0 120 120" className="w-full h-full" fill="none">
          <path d="M32 92 C32 54 58 30 92 26 C88 60 64 86 32 92 Z" stroke={accent} strokeOpacity="0.4" strokeWidth="1.3" fill={accent} fillOpacity="0.07" />
          <path d="M24 100 L80 38" stroke={accent} strokeOpacity="0.28" strokeWidth="1" />
        </svg>
      );
  }
}

export const BookCover: React.FC<BookCoverProps> = ({
  book,
  size = 'md',
  priority = false,
  className = '',
}) => {
  const { from, via, to, accent, ink, motif } = book.coverPalette;
  const imgRef = useRef<HTMLImageElement | null>(null);
  const prevUrlRef = useRef<string | undefined>(book.coverImageUrl);
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);

  useEffect(() => {
    const urlChanged = prevUrlRef.current !== book.coverImageUrl;
    prevUrlRef.current = book.coverImageUrl;

    if (urlChanged) {
      setImgError(false);
      setImgLoaded(false);
    }

    const el = imgRef.current;
    if (el && el.complete) {
      if (el.naturalWidth > 0) {
        setImgLoaded(true);
        setImgError(false);
      } else if (book.coverImageUrl) {
        setImgError(true);
      }
    }
  }, [book.coverImageUrl]);

  const showImage = Boolean(book.coverImageUrl && !imgError);

  const paddingClass =
    size === 'sm' ? 'p-2.5' : size === 'lg' ? 'p-5' : 'p-3.5';
  const titleSizeClass =
    size === 'sm'
      ? 'text-[10px] leading-tight'
      : size === 'lg'
        ? 'text-lg leading-snug'
        : 'text-[13px] leading-snug';
  const authorSizeClass =
    size === 'sm' ? 'text-[8px]' : size === 'lg' ? 'text-xs' : 'text-[10px]';

  if (showImage) {
    return (
      <div
        className={`relative w-full overflow-hidden rounded-xl border border-black/15 dark:border-white/15 select-none shadow-md aspect-[2/3] bg-[var(--bg-elevated)] ${className}`}
        style={{
          backgroundImage: `linear-gradient(145deg, ${from} 0%, ${via} 52%, ${to} 100%)`,
        }}
        title={`${book.title} — ${book.author} (${book.license.coverSource})`}
      >
        <img
          ref={imgRef}
          src={book.coverImageUrl}
          alt={`Capa de ${book.title} por ${book.author}`}
          width={220}
          height={330}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          onLoad={() => setImgLoaded(true)}
          onError={() => setImgError(true)}
          className={`absolute inset-0 block h-full w-full object-cover object-center transition-opacity duration-300 ${
            imgLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
        {/* Subtle book-spine shading & top gloss for physical depth */}
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-[6px]"
          style={{
            backgroundImage: 'linear-gradient(90deg, rgba(0,0,0,0.28), rgba(255,255,255,0.12), rgba(0,0,0,0))',
          }}
        />
        <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/10" />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-white/15 select-none shadow-md ${paddingClass} flex flex-col justify-between aspect-[2/3] ${className}`}
      style={{
        backgroundImage: `linear-gradient(145deg, ${from} 0%, ${via} 52%, ${to} 100%)`,
        color: ink,
      }}
      aria-label={`Capa editorial Zunora de ${book.title} por ${book.author}`}
    >
      {/* Subtle spine crease */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-[6px]"
        style={{
          backgroundImage: 'linear-gradient(90deg, rgba(0,0,0,0.34), rgba(255,255,255,0.08), rgba(0,0,0,0))',
        }}
      />
      {/* Ornamental double frame */}
      <div
        className="pointer-events-none absolute inset-2 rounded-lg border"
        style={{ borderColor: `${accent}33` }}
      />

      {/* Motif watermark */}
      <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 px-2 opacity-80">
        {renderMotif(motif, accent)}
      </div>

      {/* Top row */}
      <div className="relative z-10 flex items-center justify-between gap-1">
        <span
          className="inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-bold tracking-wider"
          style={{
            backgroundColor: `${accent}26`,
            color: accent,
            border: `1px solid ${accent}44`,
          }}
        >
          {book.level}
        </span>
        {size !== 'sm' && (
          <span
            className="text-[8px] font-medium uppercase tracking-[0.14em] opacity-75"
            style={{ color: ink }}
          >
            {book.year}
          </span>
        )}
      </div>

      {/* Title & Author */}
      <div className="relative z-10 my-auto py-2 text-center">
        <div
          className={`font-serif font-semibold tracking-tight line-clamp-4 ${titleSizeClass}`}
          style={{
            fontFamily: 'Georgia, Cambria, "Times New Roman", serif',
            textShadow: '0 1px 6px rgba(0,0,0,0.35)',
          }}
        >
          {book.title}
        </div>
        <div
          className="mx-auto my-2 h-px w-8 opacity-50"
          style={{ backgroundColor: accent }}
        />
        <div className={`font-medium opacity-85 line-clamp-2 ${authorSizeClass}`}>
          {book.author}
        </div>
      </div>

      {/* Honest editorial mark */}
      <div className="relative z-10 flex items-center justify-center">
        <span className="text-[7.5px] uppercase tracking-[0.2em] opacity-55">
          {size === 'sm' ? 'Zunora' : 'Zunora Edition'}
        </span>
      </div>
    </div>
  );
};
