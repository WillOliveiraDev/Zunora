import React from 'react';
import { BookOpen, ExternalLink, Scale, ShieldCheck, X } from 'lucide-react';
import { BookMetadata } from '../../types/reading.ts';
import { BookCover } from './BookCover.tsx';

interface BookLicenseModalProps {
  book: BookMetadata;
  language: 'pt' | 'en' | 'es';
  onClose: () => void;
}

const LABELS = {
  pt: {
    title: 'Fonte e Direitos Autorais',
    subtitle: 'Informações verificadas sobre esta edição de domínio público.',
    textSource: 'Origem do texto',
    gutenbergId: 'Catálogo Project Gutenberg',
    copyrightStatus: 'Status de direitos autorais',
    licenseType: 'Tipo de licença',
    coverKind: 'Tipo de capa',
    coverKindOriginal: 'Capa original histórica (domínio público)',
    coverKindHistoricArt: 'Arte / folha de rosto histórica (domínio público)',
    coverKindEditorial: 'Capa alternativa Zunora',
    coverSource: 'Origem da capa',
    coverLicense: 'Permissão da capa',
    coverRef: 'Ver fonte da capa',
    editionNote: 'Nota sobre a edição',
    difficultyNote: 'Classificação CEFR',
    openSource: 'Abrir fonte oficial',
    close: 'Fechar',
  },
  en: {
    title: 'Source & Copyright Info',
    subtitle: 'Verified metadata for this public-domain edition.',
    textSource: 'Text source',
    gutenbergId: 'Project Gutenberg ID',
    copyrightStatus: 'Copyright status',
    licenseType: 'License type',
    coverKind: 'Cover type',
    coverKindOriginal: 'Original historic cover (public domain)',
    coverKindHistoricArt: 'Historic frontispiece / title page (public domain)',
    coverKindEditorial: 'Zunora alternative cover',
    coverSource: 'Cover source',
    coverLicense: 'Cover permission',
    coverRef: 'View cover source',
    editionNote: 'Edition note',
    difficultyNote: 'CEFR classification',
    openSource: 'View official source',
    close: 'Close',
  },
  es: {
    title: 'Fuente y Derechos de Autor',
    subtitle: 'Información verificada sobre esta edición de dominio público.',
    textSource: 'Origen del texto',
    gutenbergId: 'Catálogo Project Gutenberg',
    copyrightStatus: 'Estado de derechos de autor',
    licenseType: 'Tipo de licencia',
    coverKind: 'Tipo de portada',
    coverKindOriginal: 'Portada histórica original (dominio público)',
    coverKindHistoricArt: 'Lámina / portada interior histórica (dominio público)',
    coverKindEditorial: 'Portada alternativa Zunora',
    coverSource: 'Origen de la portada',
    coverLicense: 'Permiso de la portada',
    coverRef: 'Ver fuente de la portada',
    editionNote: 'Nota sobre la edición',
    difficultyNote: 'Clasificación MCER',
    openSource: 'Abrir fuente oficial',
    close: 'Cerrar',
  },
};

export const BookLicenseModal: React.FC<BookLicenseModalProps> = ({
  book,
  language,
  onClose,
}) => {
  const t = LABELS[language];
  const coverKindLabel =
    book.coverKind === 'original_public_domain'
      ? t.coverKindOriginal
      : book.coverKind === 'historic_edition_art'
        ? t.coverKindHistoricArt
        : t.coverKindEditorial;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t.title}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-blue)]/15 text-[var(--accent-blue)]">
              <Scale className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold truncate">{t.title}</h3>
              <p className="text-xs text-[var(--text-secondary)] truncate">{book.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] transition-colors"
            aria-label={t.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 px-5 py-4 max-h-[70vh] overflow-y-auto text-xs">
          <div className="flex items-center gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3">
            <div className="w-16 shrink-0">
              <BookCover book={book} size="sm" priority />
            </div>
            <div className="min-w-0 space-y-1">
              <p className="text-sm font-semibold leading-snug text-[var(--text-primary)]">
                {book.title}
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                {book.author} · {book.year} · {book.level}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">{t.subtitle}</p>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <span className="text-[var(--text-muted)] shrink-0">{t.textSource}</span>
              <span className="font-medium text-right">{book.license.textSource}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-[var(--text-muted)] shrink-0">{t.gutenbergId}</span>
              <span className="font-mono font-medium">#{book.license.gutenbergId}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-[var(--text-muted)] shrink-0">{t.copyrightStatus}</span>
              <span className="text-right max-w-[65%]">{book.license.copyrightStatus}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-[var(--text-muted)] shrink-0">{t.licenseType}</span>
              <span className="text-right max-w-[65%]">{book.license.licenseType}</span>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-3">
              <span className="text-[var(--text-muted)] shrink-0">{t.coverKind}</span>
              <span className="font-medium text-right max-w-[65%]">{coverKindLabel}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-[var(--text-muted)] shrink-0 flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                {t.coverSource}
              </span>
              <span className="font-medium text-right max-w-[65%]">{book.license.coverSource}</span>
            </div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-[var(--text-muted)] shrink-0">{t.coverLicense}</span>
              <span className="text-right max-w-[65%]">{book.license.coverLicense}</span>
            </div>
            {book.license.coverSourceUrl && (
              <div className="flex justify-end pt-1">
                <a
                  href={book.license.coverSourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-blue)] hover:underline"
                >
                  <ExternalLink className="h-3 w-3" />
                  {t.coverRef}
                </a>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 p-3.5 space-y-1.5">
            <div className="font-medium flex items-center gap-1.5 text-[var(--text-primary)]">
              <BookOpen className="h-3.5 w-3.5 text-[var(--accent-purple)]" />
              {t.editionNote}
            </div>
            <p className="text-[var(--text-secondary)] leading-relaxed">{book.license.editionNote}</p>
            <p className="text-[var(--text-secondary)] leading-relaxed pt-1">
              <strong className="text-[var(--text-primary)]">{t.difficultyNote} ({book.level}):</strong>{' '}
              {book.difficultyNote[language]}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-subtle)] px-5 py-3.5 bg-[var(--bg-surface)]">
          <a
            href={book.license.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-blue)] hover:underline"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {t.openSource}
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-1.5 text-xs font-medium hover:bg-[var(--bg-surface-hover)] transition-colors"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};
