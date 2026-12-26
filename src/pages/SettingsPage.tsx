import { useEffect, useState } from 'react';
import { Globe2, LogOut, Moon, Shield, Sun, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useI18n } from '../contexts/I18nContext.tsx';
import { useTheme } from '../contexts/ThemeContext.tsx';
import { InterfaceLanguage, MessagePrivacy, ThemePreference } from '../types/user.ts';
import { normalizeLanguageCode, SUPPORTED_LANGUAGES } from '../utils/languages.ts';
import { Reveal } from '../components/common/Reveal.tsx';
import { Toast } from '../components/common/Toast.tsx';
import { GuestAccountPrompt } from '../components/guest/GuestAccountPrompt.tsx';

export function SettingsPage() {
  const {
    user,
    profile,
    account,
    isGuest,
    guestProfile,
    signOutUser,
    linkGuestAccountWithGoogle,
    exitGuestMode,
    syncLanguagePreference,
    syncNativeLanguagePreference,
    syncThemePreference,
    syncPrivacyPreferences,
  } = useAuth();
  const { t, language } = useI18n();
  const { theme } = useTheme();
  const [linkingGoogle, setLinkingGoogle] = useState(false);

  const [guidelinesOpen, setGuidelinesOpen] = useState(false);
  const [guidelinesClosing, setGuidelinesClosing] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const openGuidelines = () => {
    setGuidelinesClosing(false);
    setGuidelinesOpen(true);
  };

  const closeGuidelines = () => {
    setGuidelinesClosing(true);
  };

  useEffect(() => {
    if (!guidelinesClosing) return;
    const timer = window.setTimeout(() => {
      setGuidelinesOpen(false);
      setGuidelinesClosing(false);
    }, 170);
    return () => window.clearTimeout(timer);
  }, [guidelinesClosing]);

  const saveErrorText =
    language === 'pt'
      ? 'Não foi possível salvar a alteração agora. Tente novamente.'
      : language === 'es'
        ? 'No se pudo guardar el cambio ahora. Inténtalo de nuevo.'
        : 'Unable to save this change right now. Please try again.';

  const handleLanguage = async (next: InterfaceLanguage) => {
    if (next === language) return;
    try {
      await syncLanguagePreference(next);
      setToast({ message: t.settings.savedToast, type: 'success' });
    } catch {
      setToast({ message: saveErrorText, type: 'error' });
    }
  };

  const currentNativeBcp47 = normalizeLanguageCode(
    isGuest ? guestProfile?.nativeLanguage : profile?.nativeLanguage,
    language,
  );

  const handleNativeLanguage = async (nextBcp47: string) => {
    if (nextBcp47 === currentNativeBcp47) return;
    try {
      await syncNativeLanguagePreference(nextBcp47);
      // Keep UI language smoothly aligned for languages that have a full UI bundle
      if (nextBcp47 === 'pt-BR' || nextBcp47 === 'pt-PT') {
        await syncLanguagePreference('pt');
      } else if (nextBcp47 === 'es') {
        await syncLanguagePreference('es');
      } else if (nextBcp47 === 'en') {
        await syncLanguagePreference('en');
      }
      setToast({ message: t.settings.savedToast, type: 'success' });
    } catch {
      setToast({ message: saveErrorText, type: 'error' });
    }
  };

  const handleTheme = async (next: ThemePreference) => {
    if (next === theme) return;
    try {
      await syncThemePreference(next);
      setToast({ message: t.settings.savedToast, type: 'success' });
    } catch {
      setToast({ message: saveErrorText, type: 'error' });
    }
  };

  const currentMessagePrivacy: MessagePrivacy = profile?.messagePrivacy ?? 'everyone';
  const currentShowOnline = profile?.showOnlineStatus !== false;

  const handleMessagePrivacy = async (next: MessagePrivacy) => {
    if (next === currentMessagePrivacy) return;
    try {
      await syncPrivacyPreferences({ messagePrivacy: next });
      setToast({ message: t.settings.savedToast, type: 'success' });
    } catch {
      setToast({ message: saveErrorText, type: 'error' });
    }
  };

  const handleToggleOnline = async () => {
    try {
      await syncPrivacyPreferences({ showOnlineStatus: !currentShowOnline });
      setToast({ message: t.settings.savedToast, type: 'success' });
    } catch {
      setToast({ message: saveErrorText, type: 'error' });
    }
  };

  const languageOptions: { code: InterfaceLanguage; label: string }[] = [
    { code: 'pt', label: 'Português' },
    { code: 'en', label: 'English' },
    { code: 'es', label: 'Español' },
  ];

  const translationLabel =
    language === 'pt'
      ? {
          title: 'Idioma de tradução e perfil',
          desc: 'Usado automaticamente para traduzir palavras nos livros. A pronúncia em áudio permanece sempre em inglês americano (en-US).',
        }
      : language === 'es'
        ? {
            title: 'Idioma de traducción y perfil',
            desc: 'Se usa automáticamente para traducir palabras en los libros. La pronunciación en audio permanece siempre en inglés americano (en-US).',
          }
        : {
            title: 'Translation & profile language',
            desc: 'Automatically used for book word translations. Audio pronunciation always uses American English (en-US).',
          };

  return (
    <div className="space-y-8 max-w-3xl">
      <header className="space-y-1.5 pb-5 border-b border-slate-200/80 dark:border-navy-700/70">
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
          {t.settings.title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {t.settings.subtitle}
        </p>
      </header>

      {/* Preferences */}
      <Reveal>
        <section className="rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-6 sm:p-7 divide-y divide-slate-100 dark:divide-navy-800">
          <div className="pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5 max-w-md">
              <div className="flex items-center gap-1.5">
                <Globe2 className="w-4 h-4 text-[#426BFF] shrink-0" />
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  {translationLabel.title}
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {translationLabel.desc}
              </p>
            </div>

            <select
              aria-label={translationLabel.title}
              value={currentNativeBcp47}
              onChange={(e) => void handleNativeLanguage(e.target.value)}
              className="h-10 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 px-3 text-xs font-medium text-slate-900 dark:text-slate-100 focus:border-[#426BFF] focus:outline-none focus:ring-2 focus:ring-[#426BFF]/30 min-w-[215px] [color-scheme:light] dark:[color-scheme:dark]"
            >
              {SUPPORTED_LANGUAGES.map((item) => (
                <option
                  key={item.bcp47}
                  value={item.bcp47}
                  className="bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100"
                >
                  {item.nativeLabel} ({item.bcp47})
                </option>
              ))}
            </select>
          </div>

          <div className="py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {t.settings.interfaceLanguage}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.settings.interfaceLanguageDesc}
              </p>
            </div>

            <div className="inline-flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 shrink-0">
              {languageOptions.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => void handleLanguage(opt.code)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer whitespace-nowrap active:scale-95 ${
                    language === opt.code
                      ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-0.5">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {t.settings.appearance}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.settings.appearanceDesc}
              </p>
            </div>

            <div className="inline-flex gap-1 p-1 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 shrink-0">
              <button
                type="button"
                onClick={() => void handleTheme('dark')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap active:scale-95 ${
                  theme === 'dark'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>{t.settings.darkLabel}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleTheme('light')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap active:scale-95 ${
                  theme === 'light'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>{t.settings.lightLabel}</span>
              </button>
            </div>
          </div>
        </section>
      </Reveal>

      {/* Account & Safety */}
      <Reveal delayMs={80}>
        <section className="rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-6 sm:p-7 divide-y divide-slate-100 dark:divide-navy-800">
          <div className="pb-5 space-y-1">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {t.settings.accountSection}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isGuest
                ? language === 'pt'
                  ? 'Suas preferências de idioma e tema ficam salvas localmente neste navegador.'
                  : language === 'es'
                    ? 'Tus preferencias de idioma y tema se guardan localmente en este navegador.'
                    : 'Your language and theme preferences are stored locally in this browser.'
                : t.settings.privacyNote}
            </p>
          </div>

          {isGuest ? (
            <div className="pt-5">
              <GuestAccountPrompt
                compact
                title={
                  language === 'pt'
                    ? 'Privacidade, amigos e sincronização'
                    : language === 'es'
                      ? 'Privacidad, amigos y sincronización'
                      : 'Privacy, friends & sync'
                }
                description={
                  language === 'pt'
                    ? 'Crie uma conta Google para controlar quem pode enviar mensagens, mostrar status online e sincronizar em todos os dispositivos.'
                    : language === 'es'
                      ? 'Crea una cuenta Google para configurar mensajes, estado en línea y sincronizar entre dispositivos.'
                      : 'Create a Google account to configure message privacy, online status, and cross-device sync.'
                }
              />
            </div>
          ) : (
            <>
              <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {t.settings.messagePrivacyLabel}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
                    {t.settings.messagePrivacyDesc}
                  </p>
                </div>

                <div className="inline-flex gap-1 p-1 rounded-xl bg-slate-100 dark:bg-navy-950 border border-slate-200 dark:border-navy-700 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleMessagePrivacy('everyone')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                      currentMessagePrivacy === 'everyone'
                        ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {t.settings.messagePrivacyEveryone}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleMessagePrivacy('friends')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                      currentMessagePrivacy === 'friends'
                        ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {t.settings.messagePrivacyFriends}
                  </button>
                </div>
              </div>

              <div className="py-5 flex items-center justify-between gap-4">
                <div className="space-y-0.5">
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {t.settings.showOnlineLabel}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.settings.showOnlineDesc}
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={currentShowOnline}
                  onClick={() => void handleToggleOnline()}
                  className={`relative w-11 h-6 rounded-full transition-colors shrink-0 cursor-pointer ${
                    currentShowOnline ? 'bg-blue-600' : 'bg-slate-300 dark:bg-navy-700'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      currentShowOnline ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.settings.accountEmail}
                  </p>
                  <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                    {user?.isAnonymous
                      ? language === 'pt'
                        ? 'Conta sem login (sem e-mail vinculado)'
                        : language === 'es'
                          ? 'Cuenta sin iniciar sesión (sin correo vinculado)'
                          : 'No-login account (no linked email)'
                      : account?.email || user?.email || '—'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {user?.isAnonymous && (
                    <button
                      type="button"
                      disabled={linkingGoogle}
                      onClick={async () => {
                        setLinkingGoogle(true);
                        try {
                          await linkGuestAccountWithGoogle();
                          setToast({
                            message:
                              language === 'pt'
                                ? 'Conta Google vinculada com sucesso!'
                                : language === 'es'
                                  ? '¡Cuenta Google vinculada con éxito!'
                                  : 'Google account linked successfully!',
                            type: 'success',
                          });
                        } catch (err: unknown) {
                          const code =
                            typeof err === 'object' && err !== null && 'code' in err
                              ? String((err as { code?: unknown }).code)
                              : '';
                          setToast({
                            message:
                              code === 'auth/credential-already-in-use'
                                ? language === 'pt'
                                  ? 'Esta conta Google já está em uso por outro perfil.'
                                  : 'This Google account is already linked to another profile.'
                                : code === 'auth/popup-closed-by-user'
                                  ? language === 'pt'
                                    ? 'Vinculação cancelada.'
                                    : 'Linking cancelled.'
                                  : saveErrorText,
                            type: 'error',
                          });
                        } finally {
                          setLinkingGoogle(false);
                        }
                      }}
                      className="zunora-btn-primary h-10 px-4 rounded-lg text-white text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-60"
                    >
                      {linkingGoogle
                        ? language === 'pt'
                          ? 'Vinculando...'
                          : 'Linking...'
                        : language === 'pt'
                          ? 'Vincular conta Google'
                          : language === 'es'
                            ? 'Vincular cuenta Google'
                            : 'Link Google account'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={openGuidelines}
                    className="h-10 px-4 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-xs font-medium text-slate-800 dark:text-slate-200 inline-flex items-center gap-2 transition-colors active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Shield className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>{t.settings.communityGuidelines}</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </Reveal>

      {/* Sign Out / Exit Guest */}
      <Reveal delayMs={140}>
        <section className="rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              {t.settings.sessionSection}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {isGuest
                ? language === 'pt'
                  ? 'Ao voltar para a tela inicial, seu perfil e leituras locais continuam salvos neste navegador.'
                  : language === 'es'
                    ? 'Al volver al inicio, tu perfil y lecturas locales seguirán guardados en este navegador.'
                    : 'Returning to the login screen keeps your local profile and reading data in this browser.'
                : t.settings.signOutDesc}
            </p>
          </div>

          <button
            type="button"
            onClick={() => (isGuest ? exitGuestMode(false) : void signOutUser())}
            className="h-10 px-4 rounded-lg border border-red-200 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/40 text-xs font-medium text-red-700 dark:text-red-400 inline-flex items-center gap-2 transition-colors active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>
              {isGuest
                ? language === 'pt'
                  ? 'Sair do modo visitante'
                  : language === 'es'
                    ? 'Salir del modo visitante'
                    : 'Exit guest mode'
                : t.nav.signOut}
            </span>
          </button>
        </section>
      </Reveal>

      {/* Animated Modal (Enter + Exit) */}
      {guidelinesOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="guidelines-heading"
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm ${
            guidelinesClosing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'
          }`}
          onClick={closeGuidelines}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`max-w-md w-full rounded-2xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 p-6 space-y-5 ${
              guidelinesClosing ? 'animate-modal-exit' : 'animate-modal-enter'
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <h3
                id="guidelines-heading"
                className="font-display text-lg font-semibold text-slate-900 dark:text-white"
              >
                {t.settings.guidelinesTitle}
              </h3>
              <button
                type="button"
                onClick={closeGuidelines}
                aria-label={t.settings.guidelinesClose}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {t.settings.guidelinesItems.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Shield className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={closeGuidelines}
              className="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white text-sm font-medium transition-all cursor-pointer"
            >
              {t.settings.guidelinesClose}
            </button>
          </div>
        </div>
      )}

      <Toast
        message={toast?.message ?? null}
        type={toast?.type ?? 'success'}
        onDismiss={() => setToast(null)}
      />
    </div>
  );
}
