import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookmarkCheck,
  BookmarkPlus,
  Loader2,
  RotateCw,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { WordTranslationResult } from '../../types/reading.ts';
import {
  playEnglishPronunciation,
  stopEnglishPronunciation,
} from '../../services/readingApi.ts';
import {
  getLanguageDirection,
  getLanguageDisplayLabel,
} from '../../utils/languages.ts';

export interface AnchorRect {
  top: number;
  bottom: number;
  left: number;
  right: number;
  width: number;
}

interface WordTranslatorPopoverProps {
  selectedWord: string;
  sentence: string;
  anchorRect: AnchorRect | null;
  loading: boolean;
  error: string | null;
  saveError: string | null;
  result: WordTranslationResult | null;
  isSaved: boolean;
  savedOtherLanguageNote?: { languageLabel: string; translation: string } | null;
  savingVocab: boolean;
  language: 'pt' | 'en' | 'es';
  readerTheme: 'dark' | 'light' | 'sepia';
  onClose: () => void;
  onRetry: () => void;
  onSaveVocabulary: (result: WordTranslationResult) => void;
  onRemoveVocabulary: () => void;
}

const LABELS = {
  pt: {
    translating: 'Consultando significado no contexto...',
    baseForm: 'Forma base',
    contextMeaning: 'Significado no contexto',
    otherMeanings: 'Outros sentidos',
    example: 'Exemplo',
    save: '+ Salvar no meu vocabulário',
    saved: '✓ Salva no meu vocabulário',
    saving: 'Salvando...',
    remove: 'Remover',
    listen: 'Ouvir pronúncia',
    retry: 'Tentar novamente',
    close: 'Fechar',
  },
  en: {
    translating: 'Looking up meaning in context...',
    baseForm: 'Base form',
    contextMeaning: 'Meaning in context',
    otherMeanings: 'Other meanings',
    example: 'Example',
    save: '+ Save to my vocabulary',
    saved: '✓ Saved to my vocabulary',
    saving: 'Saving...',
    remove: 'Remove',
    listen: 'Listen to pronunciation',
    retry: 'Try again',
    close: 'Close',
  },
  es: {
    translating: 'Consultando significado en contexto...',
    baseForm: 'Forma base',
    contextMeaning: 'Significado en contexto',
    otherMeanings: 'Otros sentidos',
    example: 'Ejemplo',
    save: '+ Guardar en mi vocabulario',
    saved: '✓ Guardada en mi vocabulario',
    saving: 'Guardando...',
    remove: 'Eliminar',
    listen: 'Escuchar pronunciación',
    retry: 'Reintentar',
    close: 'Cerrar',
  },
};

export const WordTranslatorPopover: React.FC<WordTranslatorPopoverProps> = ({
  selectedWord,
  sentence,
  anchorRect,
  loading,
  error,
  saveError,
  result,
  isSaved,
  savedOtherLanguageNote,
  savingVocab,
  language,
  readerTheme,
  onClose,
  onRetry,
  onSaveVocabulary,
  onRemoveVocabulary,
}) => {
  const t = LABELS[language];
  const [audioState, setAudioState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [audioError, setAudioError] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true,
  );

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // Stop playback when changing word or closing popup (never auto-play on open)
  useEffect(() => {
    setAudioState('idle');
    setAudioError(false);
    return () => {
      stopEnglishPronunciation();
    };
  }, [selectedWord]);

  const handlePlayAudio = async () => {
    if (audioState === 'playing' || audioState === 'loading') {
      stopEnglishPronunciation();
      setAudioState('idle');
      return;
    }

    setAudioError(false);
    setAudioState('loading');
    const played = await playEnglishPronunciation(selectedWord, result?.audioUrl, {
      onLoading: () => setAudioState('loading'),
      onPlaying: () => setAudioState('playing'),
    });
    setAudioState('idle');
    if (!played) {
      setAudioError(true);
    }
  };

  // Smart desktop positioning near clicked word, clamped inside viewport edges
  const desktopStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (!isDesktop || !anchorRect || typeof window === 'undefined') return undefined;
    const POP_W = 368;
    const POP_EST_H = 380;
    const GAP = 10;
    const EDGE = 14;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = anchorRect.left + anchorRect.width / 2 - POP_W / 2;
    left = Math.max(EDGE, Math.min(left, vw - POP_W - EDGE));

    const spaceBelow = vh - anchorRect.bottom - EDGE;
    const spaceAbove = anchorRect.top - 64; // leave space below reader header

    let top: number;
    if (spaceBelow >= 260 || spaceBelow >= spaceAbove) {
      top = Math.min(anchorRect.bottom + GAP, vh - POP_EST_H - EDGE);
    } else {
      top = Math.max(70, anchorRect.top - POP_EST_H - GAP);
    }
    top = Math.max(70, Math.min(top, vh - 220));

    return {
      position: 'fixed',
      left: `${Math.round(left)}px`,
      top: `${Math.round(top)}px`,
      width: `${POP_W}px`,
      maxHeight: `${Math.min(480, Math.max(240, vh - top - EDGE))}px`,
    };
  }, [isDesktop, anchorRect]);

  const surfaceClass =
    readerTheme === 'light'
      ? 'bg-white border-slate-200 text-slate-900'
      : readerTheme === 'sepia'
        ? 'bg-[#fbf4e4] border-[#dfd1b5] text-[#3a2f22]'
        : 'bg-[#111827] border-slate-700/80 text-slate-100';

  const mutedClass =
    readerTheme === 'light'
      ? 'text-slate-500'
      : readerTheme === 'sepia'
        ? 'text-[#73624a]'
        : 'text-slate-400';

  const subtleBoxClass =
    readerTheme === 'light'
      ? 'bg-slate-50 border-slate-200/80'
      : readerTheme === 'sepia'
        ? 'bg-[#f2e8d0] border-[#dfd1b5]'
        : 'bg-slate-900/70 border-slate-700/60';

  const accentTextClass =
    readerTheme === 'light'
      ? 'text-[#315BDB]'
      : readerTheme === 'sepia'
        ? 'text-[#7a4b1f]'
        : 'text-[#6c92ff]';

  return (
    <div
      className={
        isDesktop && desktopStyle
          ? 'z-[120] pointer-events-none'
          : 'fixed inset-x-0 bottom-0 z-[120] flex justify-center px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pointer-events-none'
      }
      style={desktopStyle}
      role="dialog"
      aria-label={selectedWord}
    >
      <div
        className={`pointer-events-auto w-full ${
          isDesktop && desktopStyle ? 'max-h-[inherit]' : 'max-w-md max-h-[68vh]'
        } overflow-y-auto rounded-2xl border shadow-2xl animate-modal-enter ${surfaceClass}`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-2 border-b border-current/10 px-4 py-3 backdrop-blur-md bg-inherit">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg font-bold tracking-tight break-words">
                {selectedWord}
              </h3>
              <button
                type="button"
                onClick={() => void handlePlayAudio()}
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all cursor-pointer ${
                  audioState === 'playing'
                    ? 'border-[#426BFF] bg-[#426BFF]/20 text-[#426BFF] ring-2 ring-[#426BFF]/30'
                    : audioState === 'loading'
                      ? 'border-[#426BFF]/50 bg-[#426BFF]/10 text-[#426BFF]'
                      : 'border-current/20 hover:bg-[#426BFF]/15 hover:text-[#426BFF] hover:border-[#426BFF]/40'
                }`}
                title={`${t.listen} (en-US)`}
                aria-label={`${t.listen} (en-US)`}
                aria-pressed={audioState === 'playing'}
              >
                {audioState === 'loading' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Volume2
                    className={`h-4 w-4 ${audioState === 'playing' ? 'animate-pulse' : ''}`}
                  />
                )}
              </button>
              {result?.phonetic && (
                <span className={`text-xs font-mono ${mutedClass}`}>
                  {result.phonetic}
                </span>
              )}
            </div>

            {audioError && (
              <p className="mt-1 text-[11px] text-rose-500 dark:text-rose-400">
                {language === 'pt'
                  ? 'Não foi possível reproduzir o áudio agora.'
                  : language === 'es'
                    ? 'No se pudo reproducir el audio ahora.'
                    : 'Unable to play pronunciation audio right now.'}
              </p>
            )}

            {result &&
              result.lemma &&
              result.lemma.toLowerCase() !== selectedWord.toLowerCase() && (
                <p className={`mt-0.5 text-[11px] ${mutedClass}`}>
                  {t.baseForm}: <span className="font-medium">{result.lemma}</span>
                </p>
              )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className={`rounded-lg p-1.5 ${mutedClass} hover:bg-current/10 transition-colors`}
            aria-label={t.close}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3 text-xs">
          {loading && (
            <div className="flex items-center gap-2.5 py-6 justify-center">
              <Loader2 className="h-4 w-4 animate-spin text-[#426BFF]" />
              <span className={mutedClass}>{t.translating}</span>
            </div>
          )}

          {!loading && error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 space-y-2.5">
              <div className="flex items-start gap-2 text-rose-500 dark:text-rose-400">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <p className="leading-relaxed">{error}</p>
              </div>
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/20 px-3 py-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-200 hover:bg-rose-500/30 transition-colors"
              >
                <RotateCw className="h-3 w-3" />
                {t.retry}
              </button>
            </div>
          )}

          {!loading && !error && result && (
            <>
              {/* Main Translation + Part of Speech + Target Language */}
              <div className="flex flex-wrap items-baseline gap-2">
                <span
                  dir={getLanguageDirection(result.targetLanguage)}
                  className={`text-base font-bold ${accentTextClass}`}
                >
                  {result.translation}
                </span>
                {result.partOfSpeech && (
                  <span
                    className={`inline-flex rounded-md border border-current/15 px-1.5 py-0.5 text-[10px] font-medium ${mutedClass}`}
                  >
                    {result.partOfSpeech}
                  </span>
                )}
                <span
                  className={`ml-auto inline-flex rounded-md bg-[#426BFF]/10 px-1.5 py-0.5 text-[10px] font-medium ${accentTextClass}`}
                >
                  {getLanguageDisplayLabel(result.targetLanguage)}
                </span>
              </div>

              {/* Saved-in-another-language preserved record note */}
              {savedOtherLanguageNote && (
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-700 dark:text-emerald-300">
                  {language === 'pt'
                    ? `Já salva em ${savedOtherLanguageNote.languageLabel}: `
                    : language === 'es'
                      ? `Ya guardada en ${savedOtherLanguageNote.languageLabel}: `
                      : `Already saved in ${savedOtherLanguageNote.languageLabel}: `}
                  <strong className="font-semibold">{savedOtherLanguageNote.translation}</strong>
                </div>
              )}

              {/* Contextual Meaning */}
              {result.contextMeaning && (
                <div className={`rounded-xl border p-3 ${subtleBoxClass}`}>
                  <div
                    className={`text-[10px] font-semibold uppercase tracking-wider mb-1 ${mutedClass}`}
                  >
                    {t.contextMeaning}
                  </div>
                  <p
                    dir={getLanguageDirection(result.targetLanguage)}
                    className="leading-relaxed text-[12.5px]"
                  >
                    {result.contextMeaning}
                  </p>
                </div>
              )}

              {/* Alternative Meanings */}
              {result.otherMeanings.length > 0 && (
                <div>
                  <div
                    className={`text-[10px] font-semibold uppercase tracking-wider mb-1 ${mutedClass}`}
                  >
                    {t.otherMeanings}
                  </div>
                  <p className="leading-relaxed opacity-90">
                    {result.otherMeanings.join(' · ')}
                  </p>
                </div>
              )}

              {/* Example Sentence */}
              {result.example && (
                <div className={`rounded-xl border p-3 ${subtleBoxClass}`}>
                  <div
                    className={`text-[10px] font-semibold uppercase tracking-wider mb-1 ${mutedClass}`}
                  >
                    {t.example}
                  </div>
                  <p className="italic leading-relaxed">{result.example}</p>
                  {result.exampleTranslation && (
                    <p className={`mt-1 leading-relaxed ${mutedClass}`}>
                      {result.exampleTranslation}
                    </p>
                  )}
                </div>
              )}

              {/* Source Sentence Preview (only when example differs from sentence) */}
              {sentence && sentence !== result.example && (
                <p className={`text-[11px] leading-relaxed line-clamp-2 ${mutedClass}`}>
                  “{sentence}”
                </p>
              )}

              {/* Non-destructive Save Error Notice */}
              {saveError && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-[11px] text-rose-500 dark:text-rose-300 flex items-start gap-1.5">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>{saveError}</span>
                </div>
              )}

              {/* Save / Saved + Remove CTA */}
              {isSaved ? (
                <div className="flex items-center gap-2">
                  <div className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 px-3 py-2.5 text-xs font-semibold">
                    <BookmarkCheck className="h-3.5 w-3.5" />
                    {t.saved}
                  </div>
                  <button
                    type="button"
                    disabled={savingVocab}
                    onClick={onRemoveVocabulary}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-xs font-semibold text-rose-500 dark:text-rose-300 hover:bg-rose-500/20 disabled:opacity-50 transition-colors shrink-0"
                    title={t.remove}
                    aria-label={t.remove}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">{t.remove}</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={savingVocab}
                  onClick={() => onSaveVocabulary(result)}
                  className="zunora-btn-primary w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {savingVocab ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      {t.saving}
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="h-3.5 w-3.5" />
                      {t.save}
                    </>
                  )}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
