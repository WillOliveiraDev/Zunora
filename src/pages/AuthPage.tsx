import { useState } from 'react';
import { BookOpen, HardDrive, MessageSquare, Moon, ShieldCheck, Sparkles, Sun, UserPlus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useI18n } from '../contexts/I18nContext.tsx';
import { useTheme } from '../contexts/ThemeContext.tsx';
import { InterfaceLanguage } from '../types/user.ts';
import { ZunoraLogo } from '../components/brand/ZunoraLogo.tsx';
import { GuestProfileModal } from '../components/guest/GuestProfileModal.tsx';
import { extractSafeAuthErrorCode } from '../firebase/authDiagnostics.ts';
import { hasGuestDataToMigrate } from '../utils/guestStorage.ts';

const HERO_IMAGE = '/src/assets/images/reading_editorial_desk_1797868263940.jpg';

const LANG_OPTIONS: { code: InterfaceLanguage; label: string }[] = [
  { code: 'pt', label: 'PT' },
  { code: 'en', label: 'EN' },
  { code: 'es', label: 'ES' },
];

interface AuthPageProps {
  notice?: string | null;
}

export function AuthPage({ notice }: AuthPageProps = {}) {
  const { signInWithGoogle, createAnonymousAccount, enterAsGuest, guestProfile } = useAuth();
  const { t, language, setLanguage } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [guestModalOpen, setGuestModalOpen] = useState(false);
  const hasSavedGuest = hasGuestDataToMigrate();

  const guestCopy =
    language === 'pt'
      ? {
          divider: 'ou explore sem login',
          createLocal: 'Criar perfil sem login',
          resumeNote: 'Perfil ou leitura local salvos neste navegador.',
        }
      : language === 'es'
        ? {
            divider: 'o explora sin iniciar sesión',
            createLocal: 'Crear perfil sin iniciar sesión',
            resumeNote: 'Perfil o lectura local guardados en este navegador.',
          }
        : {
            divider: 'or explore without signing in',
            createLocal: 'Create profile without login',
            resumeNote: 'Local profile or reading progress saved in this browser.',
          };

  const handleGoogleLogin = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code = extractSafeAuthErrorCode(err);
      if (code === 'auth/popup-blocked') {
        setError(`${t.auth.errorPopupBlocked} (${code})`);
      } else if (code === 'auth/unauthorized-domain') {
        setError(`${t.auth.errorUnauthorizedDomain} (${code})`);
      } else if (code === 'auth/operation-not-allowed') {
        setError(`${t.auth.errorOperationNotAllowed} (${code})`);
      } else if (code === 'auth/invalid-api-key') {
        setError(`${t.auth.errorInvalidApiKey} (${code})`);
      } else if (code === 'auth/network-request-failed') {
        setError(`${t.auth.errorNetwork} (${code})`);
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setError(code !== 'unknown' ? `${t.auth.errorGeneric} (${code})` : t.auth.errorGeneric);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-[#090D18] text-slate-900 dark:text-[#F5F6FA]">
      {/* Top Bar */}
      <header className="h-[72px] border-b border-slate-200/80 dark:border-navy-700/80 bg-white/85 dark:bg-[#090D18]/85 backdrop-blur-md">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center shrink-0">
            <ZunoraLogo size="xs" />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label="Language"
              className="flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-navy-850 border border-slate-200 dark:border-navy-700"
            >
              {LANG_OPTIONS.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => setLanguage(opt.code)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    language === opt.code
                      ? 'bg-white dark:bg-navy-700 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={t.nav.toggleTheme}
              className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-[18px] h-[18px]" /> : <Moon className="w-[18px] h-[18px]" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Content */}
      <main className="flex-1 flex items-center py-8 sm:py-14 px-4 sm:px-6">
        <div className="max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch animate-page-enter">
          {/* Left: Editorial Copy & Login Action */}
          <div className="lg:col-span-6 flex flex-col justify-center gap-8">
            <div className="space-y-4">
              <p className="text-xs font-semibold tracking-wide text-[#315BDB] dark:text-[#9565F5]">
                {t.auth.tagline}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight leading-[1.12] text-slate-900 dark:text-white [text-wrap:balance]">
                {t.auth.headline}
              </h1>
              <p className="text-base leading-relaxed text-slate-600 dark:text-slate-400 max-w-lg">
                {t.auth.subtitle}
              </p>
            </div>

            <div className="space-y-3">
              {notice && (
                <p className="rounded-xl border border-[#426BFF]/30 dark:border-[#9565F5]/30 bg-[#315BDB]/8 dark:bg-[#713CEB]/12 px-3.5 py-2.5 text-xs font-medium text-[#101B3A] dark:text-indigo-200">
                  {notice}
                </p>
              )}

              <button
                type="button"
                onClick={() => void handleGoogleLogin()}
                disabled={submitting}
                className="zunora-btn-primary w-full sm:w-auto min-w-[260px] h-12 px-6 rounded-xl active:scale-[0.98] disabled:opacity-60 text-white font-medium text-sm flex items-center justify-center gap-3 cursor-pointer"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                  />
                </svg>
                <span className="whitespace-nowrap">
                  {submitting ? t.auth.signingIn : t.auth.continueWithGoogle}
                </span>
              </button>

              <div className="pt-2 space-y-2.5 max-w-[440px]">
                <div className="flex items-center gap-3">
                  <div className="h-px flex-1 bg-slate-200 dark:bg-navy-700/80" />
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {guestCopy.divider}
                  </span>
                  <div className="h-px flex-1 bg-slate-200 dark:bg-navy-700/80" />
                </div>

                <button
                  type="button"
                  onClick={() => setGuestModalOpen(true)}
                  disabled={submitting}
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 hover:bg-slate-50 dark:hover:bg-navy-800 text-slate-800 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 active:scale-[0.98]"
                >
                  <UserPlus className="w-4 h-4 text-[#713CEB] dark:text-[#A78BFA] shrink-0" />
                  <span className="whitespace-nowrap">{guestCopy.createLocal}</span>
                </button>

                {hasSavedGuest && (
                  <p className="flex items-center gap-1.5 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                    <HardDrive className="w-3.5 h-3.5 shrink-0" />
                    <span>{guestCopy.resumeNote}</span>
                  </p>
                )}
              </div>

              {error && (
                <p
                  role="alert"
                  className="text-sm text-red-600 dark:text-red-400 pt-1"
                >
                  {error}
                </p>
              )}

              <p className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#315BDB] dark:text-[#9565F5]" />
                <span>{t.auth.privacyNote}</span>
              </p>
            </div>

            <div className="pt-6 border-t border-slate-200 dark:border-navy-700/80 grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-slate-900 dark:text-white font-display font-semibold text-sm">
                  <BookOpen className="w-4 h-4 text-[#315BDB] dark:text-[#9565F5] shrink-0" />
                  <span>{t.auth.pillarOneTitle}</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {t.auth.pillarOneDesc}
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-slate-900 dark:text-white font-display font-semibold text-sm">
                  <MessageSquare className="w-4 h-4 text-[#315BDB] dark:text-[#9565F5] shrink-0" />
                  <span>{t.auth.pillarTwoTitle}</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {t.auth.pillarTwoDesc}
                </p>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-slate-900 dark:text-white font-display font-semibold text-sm">
                  <Sparkles className="w-4 h-4 text-[#315BDB] dark:text-[#9565F5] shrink-0" />
                  <span>{t.auth.pillarThreeTitle}</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {t.auth.pillarThreeDesc}
                </p>
              </div>
            </div>
          </div>

          {/* Right: Editorial Reading Photography */}
          <div className="lg:col-span-6 flex">
            <div className="relative w-full min-h-[280px] lg:min-h-[500px] rounded-2xl overflow-hidden border border-slate-200 dark:border-navy-700 bg-gradient-to-br from-[#090D18] via-[#101B3A] to-[#713CEB]/35">
              {!imgFailed && (
                <img
                  src={HERO_IMAGE}
                  alt="Open hardcover book on a calm study desk for English reading"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover object-center lg:absolute lg:inset-0"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-[#090D18]/85 via-[#101B3A]/25 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 space-y-1.5">
                <p className="text-xs text-indigo-200/90 font-medium">
                  {t.auth.heroOverlayEyebrow}
                </p>
                <p className="font-display text-lg sm:text-xl font-semibold text-white max-w-md leading-snug">
                  {t.auth.heroOverlayTitle}
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      <GuestProfileModal
        open={guestModalOpen}
        initialProfile={guestProfile}
        onClose={() => setGuestModalOpen(false)}
        onSave={async (data) => {
          try {
            await createAnonymousAccount({
              displayName: data.displayName,
              username: data.username,
              avatarDataUrl: data.avatarDataUrl,
              englishLevel: data.englishLevel,
              nativeLanguage: data.nativeLanguage,
            });
            setGuestModalOpen(false);
          } catch (err: unknown) {
            const code = extractSafeAuthErrorCode(err);
            if (
              code === 'auth/operation-not-allowed' ||
              code === 'auth/admin-restricted-operation'
            ) {
              // Anonymous Auth isn't toggled on in Firebase Console yet — keep the user moving smoothly with their local profile for reading!
              enterAsGuest({
                ...data,
                interfaceLanguage: language,
                themePreference: theme,
              });
              setGuestModalOpen(false);
              return;
            }
            throw err;
          }
        }}
      />
    </div>
  );
}
