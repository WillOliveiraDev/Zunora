import { useState } from 'react';
import { BookOpen, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { useI18n } from '../../contexts/I18nContext.tsx';
import { extractSafeAuthErrorCode } from '../../firebase/authDiagnostics.ts';

interface GuestAccountPromptProps {
  title: string;
  description: string;
  compact?: boolean;
  onGoToReading?: () => void;
}

const COPY = {
  pt: {
    badge: 'Recurso de conta registrada',
    cta: 'Criar conta com Google e manter dados',
    connecting: 'Conectando...',
    readingCta: 'Ir para Reading',
    note: 'Seu progresso de leitura, favoritos, vocabulário e perfil local serão transferidos automaticamente.',
  },
  en: {
    badge: 'Registered account feature',
    cta: 'Create Google account & keep data',
    connecting: 'Connecting...',
    readingCta: 'Go to Reading',
    note: 'Your local reading progress, favorites, vocabulary, and profile will transfer automatically.',
  },
  es: {
    badge: 'Función de cuenta registrada',
    cta: 'Crear cuenta Google y conservar datos',
    connecting: 'Conectando...',
    readingCta: 'Ir a Reading',
    note: 'Tu progreso de lectura, favoritos, vocabulario y perfil local se transferirán automáticamente.',
  },
} as const;

export function GuestAccountPrompt({
  title,
  description,
  compact = false,
  onGoToReading,
}: GuestAccountPromptProps) {
  const { user, signInWithGoogle, linkGuestAccountWithGoogle } = useAuth();
  const { t, language } = useI18n();
  const c = COPY[language] ?? COPY.pt;
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setSubmitting(true);
    setError(null);
    try {
      if (user?.isAnonymous) {
        await linkGuestAccountWithGoogle();
      } else {
        await signInWithGoogle();
      }
    } catch (err) {
      const code = extractSafeAuthErrorCode(err);
      if (code === 'auth/credential-already-in-use') {
        setError(
          language === 'pt'
            ? 'Esta conta Google já está vinculada a outro perfil.'
            : language === 'es'
              ? 'Esta cuenta Google ya está vinculada a otro perfil.'
              : 'This Google account is already linked to another profile.',
        );
      } else if (code === 'auth/popup-blocked') {
        setError(`${t.auth.errorPopupBlocked} (${code})`);
      } else if (code === 'auth/unauthorized-domain') {
        setError(`${t.auth.errorUnauthorizedDomain} (${code})`);
      } else if (code === 'auth/network-request-failed') {
        setError(`${t.auth.errorNetwork} (${code})`);
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setError(code !== 'unknown' ? `${t.auth.errorGeneric} (${code})` : t.auth.errorGeneric);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (compact) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 dark:border-navy-700 bg-slate-50/70 dark:bg-[#090D18]/50 p-4 space-y-2.5">
        <div className="flex items-start gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#315BDB]/10 dark:bg-[#713CEB]/18 text-[#315BDB] dark:text-[#A78BFA] flex items-center justify-center shrink-0">
            <Lock className="w-4 h-4" />
          </div>
          <div className="space-y-0.5 min-w-0">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              {title}
            </h3>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {description}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void handleSignIn()}
          disabled={submitting}
          className="zunora-btn-primary h-9 px-3.5 rounded-lg text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
        >
          <span>{submitting ? c.connecting : c.cta}</span>
        </button>
        {error && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto py-8 sm:py-14 px-2">
      <div className="rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-6 sm:p-8 text-center space-y-5 shadow-sm">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-[#315BDB]/10 dark:bg-[#713CEB]/18 border border-[#426BFF]/20 dark:border-[#9565F5]/25 flex items-center justify-center text-[#315BDB] dark:text-[#A78BFA]">
          <Lock className="w-5 h-5" />
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/25">
            {c.badge}
          </span>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            {title}
          </h1>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {description}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => void handleSignIn()}
            disabled={submitting}
            className="zunora-btn-primary w-full sm:w-auto h-11 px-5 rounded-xl text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 active:scale-[0.98]"
          >
            <span>{submitting ? c.connecting : c.cta}</span>
          </button>

          {onGoToReading && (
            <button
              type="button"
              onClick={onGoToReading}
              className="w-full sm:w-auto h-11 px-5 rounded-xl border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-sm font-medium text-slate-700 dark:text-slate-300 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
              <span>{c.readingCta}</span>
            </button>
          )}
        </div>

        {error && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
          <ShieldCheck className="w-3.5 h-3.5 text-[#315BDB] dark:text-[#9565F5] shrink-0" />
          <span>{c.note}</span>
        </p>
      </div>
    </div>
  );
}
