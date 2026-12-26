import { useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { LogoSplash } from './components/brand/LogoSplash.tsx';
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
  const { user, profile, authReady, dataLoading, dataError, retryLoadUserData, signOutUser } =
    useAuth();
  const { t } = useI18n();
  const [activeRoute, setActiveRoute] = useState<AppRoute>('home');
  const [readingTab, setReadingTab] = useState<ReadingNavTab>('library');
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

  if (!user) {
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

  if (profile && !profile.onboardingCompleted) {
    return <OnboardingPage />;
  }

  return (
    <AppShell
      activeRoute={activeRoute}
      readingTab={readingTab}
      onNavigate={handleNavigate}
      onOpenReadingTab={handleOpenReadingTab}
    >
      {publicUsername ? (
        <PublicProfilePage
          usernameLower={publicUsername}
          onBack={() => handleNavigate('discover')}
          onOpenConversation={handleOpenConversation}
          onOpenOwnProfile={() => handleNavigate('profile')}
          onOpenPublicProfile={handleOpenPublicProfile}
        />
      ) : (
        <>
          {activeRoute === 'home' && (
            <HomePage
              onOpenConversation={handleOpenConversation}
              onNavigate={handleNavigate}
              onOpenReadingTab={handleOpenReadingTab}
            />
          )}
          {activeRoute === 'conversation' && (
            <ConversationPage
              initialConversationId={pendingConvId}
              initialPartner={pendingPartner}
              initialConversation={pendingConversation}
              onInitialConsumed={handleInitialConsumed}
            />
          )}
          {activeRoute === 'discover' && (
            <DiscoverPage onOpenConversation={handleOpenConversation} />
          )}
          {activeRoute === 'reading' && (
            <ReadingPage activeTab={readingTab} onTabChange={setReadingTab} />
          )}
          {activeRoute === 'profile' && (
            <ProfilePage
              onOpenConversation={handleOpenConversation}
              onOpenPublicProfile={handleOpenPublicProfile}
            />
          )}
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
