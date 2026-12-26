import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { LogoSplash } from './components/brand/LogoSplash.tsx';
import { GuestAccountPrompt } from './components/guest/GuestAccountPrompt.tsx';
import { GuestProfilePage } from './components/guest/GuestProfilePage.tsx';
import { AppShell, ReadingNavTab } from './components/layout/AppShell.tsx';
import { AuthProvider, useAuth } from './contexts/AuthContext.tsx';
import { I18nProvider, useI18n } from './contexts/I18nContext.tsx';
import { ThemeProvider } from './contexts/ThemeContext.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { ConversationPage } from './pages/ConversationPage.tsx';
import { DiscoverPage } from './pages/DiscoverPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { OnboardingPage } from './pages/OnboardingPage.tsx';
import { ProfilePage } from './pages/ProfilePage.tsx';
import { PublicProfilePage } from './pages/PublicProfilePage.tsx';
import { ReadingPage } from './pages/ReadingPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { AppRoute, Conversation, PublicProfile } from './types/user.ts';
import { formatUsernameDisplay, parseUsernameFromPathname } from './utils/username.ts';

function AppRouter() {
  const {
    user,
    profile,
    isGuest,
    migrationNotice,
    usernameTakenNotice,
    clearMigrationNotice,
    clearUsernameTakenNotice,
    retryGuestMigration,
    linkGuestAccountWithGoogle,
    authReady,
    dataLoading,
    dataError,
    retryLoadUserData,
    signOutUser,
  } = useAuth();
  const { t, language } = useI18n();
  const [linkingGoogle, setLinkingGoogle] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [anonBannerDismissed, setAnonBannerDismissed] = useState(false);
  const [activeRoute, setActiveRoute] = useState<AppRoute>('home');
  const [readingTab, setReadingTab] = useState<ReadingNavTab>('library');
  const [isReaderOpen, setIsReaderOpen] = useState(false);
  const [publicUsername, setPublicUsername] = useState<string | null>(() =>
    typeof window !== 'undefined' ? parseUsernameFromPathname(window.location.pathname) : null,
  );
  const [pendingConvId, setPendingConvId] = useState<string | null>(null);
  const [pendingPartner, setPendingPartner] = useState<PublicProfile | null>(null);
  const [pendingConversation, setPendingConversation] = useState<Conversation | null>(null);

  useEffect(() => {
    const onPopState = () => {
      setPublicUsername(parseUsernameFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const clearPublicRoute = useCallback(() => {
    setPublicUsername(null);
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.history.pushState(null, '', '/');
    }
  }, []);

  const handleNavigate = useCallback(
    (route: AppRoute) => {
      clearPublicRoute();
      if (route !== 'reading') setIsReaderOpen(false);
      setActiveRoute(route);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [clearPublicRoute],
  );

  const handleOpenReadingTab = useCallback(
    (tab: ReadingNavTab) => {
      clearPublicRoute();
      setReadingTab(tab);
      setActiveRoute('reading');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [clearPublicRoute],
  );

  const handleOpenConversation = useCallback(
    (conversationId: string, partner: PublicProfile, conversation?: Conversation) => {
      clearPublicRoute();
      setPendingConvId(conversationId);
      setPendingPartner(partner);
      setPendingConversation(conversation ?? null);
      setActiveRoute('conversation');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [clearPublicRoute],
  );

  const handleOpenPublicProfile = useCallback((usernameLower: string) => {
    setPublicUsername(usernameLower);
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', `/@${usernameLower}`);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleInitialConsumed = useCallback(() => {
    setPendingConvId(null);
    setPendingPartner(null);
  }, []);

  if (!authReady || (user && dataLoading && !profile)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#090D18] px-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-6 h-6 rounded-full border-2 border-[#426BFF]/25 border-t-[#713CEB] animate-spin" />
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t.auth.loadingSession}
          </p>
        </div>
      </div>
    );
  }

  if (!user && !isGuest) {
    const notice = publicUsername
      ? `${t.profile.signInToViewProfile} (${formatUsernameDisplay(publicUsername)})`
      : null;
    return <AuthPage notice={notice} />;
  }

  if (dataError && !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#090D18] px-6">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 p-8 text-center space-y-5">
          <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            {t.auth.errorGeneric}
          </h1>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => void retryLoadUserData()}
              className="zunora-btn-primary h-10 px-5 rounded-lg text-white text-sm font-medium cursor-pointer"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="h-10 px-5 rounded-lg border border-slate-200 dark:border-navy-700 text-sm font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              {t.nav.signOut}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isGuest && profile && !profile.onboardingCompleted) {
    return <OnboardingPage />;
  }

  const guestCopy =
    language === 'pt'
      ? {
          discoverTitle: 'Comunidade para contas registradas',
          discoverDesc:
            'Entre com uma conta Google para descobrir outros leitores, adicionar amigos e compartilhar seu perfil.',
          chatTitle: 'Conversas para contas registradas',
          chatDesc:
            'Para conversar com outros alunos e usar o Helper de IA em mensagens, crie ou conecte uma conta Google.',
          publicProfileTitle: 'Perfis públicos exigem conta',
          publicProfileDesc: `Crie ou entre em uma conta Google para visualizar ${
            publicUsername ? formatUsernameDisplay(publicUsername) : 'este perfil'
          } e adicionar amigos.`,
          migratedOk: 'Seus dados locais foram transferidos para sua conta Google com segurança!',
          migratedUsernameTaken:
            'Dados transferidos! O @username local já estava em uso — escolha outro no seu perfil.',
          migratedPartial:
            'Alguns dados locais ainda não puderam ser transferidos. Seus dados locais foram mantidos neste navegador.',
          retryBtn: 'Tentar novamente',
          dismiss: 'Fechar',
        }
      : language === 'es'
        ? {
            discoverTitle: 'Comunidad para cuentas registradas',
            discoverDesc:
              'Inicia sesión con Google para descubrir lectores, añadir amigos y compartir tu perfil.',
            chatTitle: 'Conversaciones para cuentas registradas',
            chatDesc:
              'Para chatear con otros estudiantes y usar el Helper de IA, crea o conecta una cuenta Google.',
            publicProfileTitle: 'Los perfiles públicos requieren cuenta',
            publicProfileDesc: `Inicia sesión con Google para ver ${
              publicUsername ? formatUsernameDisplay(publicUsername) : 'este perfil'
            } y añadir amigos.`,
            migratedOk: '¡Tus datos locales se transfirieron a tu cuenta Google con seguridad!',
            migratedUsernameTaken:
              '¡Datos transferidos! Tu @username local ya estaba en uso — elige otro en tu perfil.',
            migratedPartial:
              'Algunos datos locales no pudieron transferirse aún. Se mantuvieron seguros en este navegador.',
            retryBtn: 'Reintentar',
            dismiss: 'Cerrar',
          }
        : {
            discoverTitle: 'Community requires an account',
            discoverDesc:
              'Sign in with Google to discover other readers, add friends, and share your profile.',
            chatTitle: 'Conversations require an account',
            chatDesc:
              'To chat with other learners and use the AI Helper in messages, create or connect a Google account.',
            publicProfileTitle: 'Public profiles require an account',
            publicProfileDesc: `Sign in with Google to view ${
              publicUsername ? formatUsernameDisplay(publicUsername) : 'this profile'
            } and add friends.`,
            migratedOk: 'Your local guest data was safely transferred to your Google account!',
            migratedUsernameTaken:
              'Data transferred! Your local @username was already taken — pick another in your profile.',
            migratedPartial:
              'Some local data could not be transferred yet. Your local data was kept safely in this browser.',
            retryBtn: 'Retry',
            dismiss: 'Dismiss',
          };

  const showMigrationBanner =
    !isGuest &&
    migrationNotice &&
    (migrationNotice.status === 'success' || migrationNotice.status === 'partial');

  return (
    <AppShell
      activeRoute={activeRoute}
      readingTab={readingTab}
      isReaderOpen={isReaderOpen}
      onNavigate={handleNavigate}
      onOpenReadingTab={handleOpenReadingTab}
    >
      {showMigrationBanner && migrationNotice && (
        <div
          role="status"
          className={`mb-4 rounded-xl border px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2 ${
            migrationNotice.status === 'partial'
              ? 'border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
              : 'border-emerald-300 dark:border-emerald-700/70 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
          }`}
        >
          <span>
            {migrationNotice.status === 'partial'
              ? guestCopy.migratedPartial
              : migrationNotice.transferred?.usernameTaken
                ? guestCopy.migratedUsernameTaken
                : guestCopy.migratedOk}
          </span>
          <div className="flex items-center gap-2">
            {migrationNotice.status === 'partial' && (
              <button
                type="button"
                onClick={() => void retryGuestMigration()}
                className="font-semibold underline cursor-pointer"
              >
                {guestCopy.retryBtn}
              </button>
            )}
            <button
              type="button"
              onClick={clearMigrationNotice}
              className="opacity-75 hover:opacity-100 cursor-pointer"
            >
              {guestCopy.dismiss}
            </button>
          </div>
        </div>
      )}

      {usernameTakenNotice && (
        <div
          role="status"
          className="mb-4 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2"
        >
          <span>
            {language === 'pt'
              ? 'O @username escolhido já estava em uso. Você pode escolher outro em Perfil.'
              : language === 'es'
                ? 'El @username elegido ya estaba en uso. Puedes elegir otro en Perfil.'
                : 'Your chosen @username was already taken. You can pick another in Profile.'}
          </span>
          <button
            type="button"
            onClick={clearUsernameTakenNotice}
            className="opacity-75 hover:opacity-100 cursor-pointer"
          >
            {guestCopy.dismiss}
          </button>
        </div>
      )}

      {user?.isAnonymous && !anonBannerDismissed && activeRoute !== 'conversation' && (
        <div
          role="status"
          className="mb-4 rounded-xl border border-amber-300/80 dark:border-amber-700/60 bg-amber-50/90 dark:bg-amber-950/25 text-amber-900 dark:text-amber-200 px-4 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2"
        >
          <span>
            {language === 'pt'
              ? 'Conta sem login ativa — leitura e chat liberados. Vincule uma conta Google quando quiser para acessar a Comunidade e salvar seu perfil.'
              : language === 'es'
                ? 'Cuenta sin iniciar sesión activa — lectura y chat habilitados. Vincula Google cuando quieras para acceder a la Comunidad y proteger tu perfil.'
                : 'No-login account active — reading and chat unlocked. Link Google anytime to access Community and protect your profile.'}
            {linkError && <span className="block text-red-600 dark:text-red-400 mt-0.5">{linkError}</span>}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={linkingGoogle}
              onClick={async () => {
                setLinkingGoogle(true);
                setLinkError(null);
                try {
                  await linkGuestAccountWithGoogle();
                } catch (err: unknown) {
                  const code =
                    typeof err === 'object' && err !== null && 'code' in err
                      ? String((err as { code?: unknown }).code)
                      : '';
                  if (code === 'auth/credential-already-in-use') {
                    setLinkError(
                      language === 'pt'
                        ? 'Essa conta Google já está em uso por outro perfil.'
                        : 'That Google account is already linked to another profile.',
                    );
                  } else if (code !== 'auth/popup-closed-by-user') {
                    setLinkError(
                      language === 'pt'
                        ? 'Não foi possível vincular agora.'
                        : 'Could not link right now.',
                    );
                  }
                } finally {
                  setLinkingGoogle(false);
                }
              }}
              className="font-semibold underline cursor-pointer disabled:opacity-60"
            >
              {linkingGoogle
                ? language === 'pt'
                  ? 'Vinculando...'
                  : 'Linking...'
                : language === 'pt'
                  ? 'Vincular Google'
                  : language === 'es'
                    ? 'Vincular Google'
                    : 'Link Google'}
            </button>
            <button
              type="button"
              onClick={() => setAnonBannerDismissed(true)}
              className="opacity-75 hover:opacity-100 cursor-pointer"
            >
              {guestCopy.dismiss}
            </button>
          </div>
        </div>
      )}

      {publicUsername ? (
        isGuest || user?.isAnonymous ? (
          <GuestAccountPrompt
            title={guestCopy.publicProfileTitle}
            description={guestCopy.publicProfileDesc}
            onGoToReading={() => handleOpenReadingTab('library')}
          />
        ) : (
          <PublicProfilePage
            usernameLower={publicUsername}
            onBack={() => handleNavigate('discover')}
            onOpenConversation={handleOpenConversation}
            onOpenOwnProfile={() => handleNavigate('profile')}
            onOpenPublicProfile={handleOpenPublicProfile}
          />
        )
      ) : (
        <>
          {activeRoute === 'home' && (
            <HomePage
              onOpenConversation={handleOpenConversation}
              onNavigate={handleNavigate}
              onOpenReadingTab={handleOpenReadingTab}
            />
          )}
          {activeRoute === 'conversation' &&
            (isGuest ? (
              <GuestAccountPrompt
                title={guestCopy.chatTitle}
                description={guestCopy.chatDesc}
                onGoToReading={() => handleOpenReadingTab('library')}
              />
            ) : (
              <ConversationPage
                initialConversationId={pendingConvId}
                initialPartner={pendingPartner}
                initialConversation={pendingConversation}
                onInitialConsumed={handleInitialConsumed}
              />
            ))}
          {activeRoute === 'discover' &&
            (isGuest || user?.isAnonymous ? (
              <GuestAccountPrompt
                title={guestCopy.discoverTitle}
                description={guestCopy.discoverDesc}
                onGoToReading={() => handleOpenReadingTab('library')}
              />
            ) : (
              <DiscoverPage onOpenConversation={handleOpenConversation} />
            ))}
          {activeRoute === 'reading' && (
            <ReadingPage
              activeTab={readingTab}
              onTabChange={setReadingTab}
              onReaderOpenChange={setIsReaderOpen}
            />
          )}
          {activeRoute === 'profile' &&
            (isGuest ? (
              <GuestProfilePage />
            ) : (
              <ProfilePage
                onOpenConversation={handleOpenConversation}
                onOpenPublicProfile={handleOpenPublicProfile}
              />
            ))}
          {activeRoute === 'settings' && <SettingsPage />}
        </>
      )}
    </AppShell>
  );
}

export default function App() {
  const [splashDone, setSplashDone] = useState(false);

  const handleSplashComplete = useCallback(() => {
    setSplashDone(true);
  }, []);

  return (
    <ErrorBoundary>
      <ThemeProvider>
        <I18nProvider>
          <AuthProvider>
            {!splashDone && <LogoSplash onComplete={handleSplashComplete} />}
            <AppRouter />
          </AuthProvider>
        </I18nProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
