import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Compass,
  Home,
  Library,
  Menu,
  MessageSquare,
  Settings,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { useI18n } from '../../contexts/I18nContext.tsx';
import { AppRoute } from '../../types/user.ts';
import { ZunoraLogo } from '../brand/ZunoraLogo.tsx';
import { UserAvatar } from '../common/UserAvatar.tsx';

export type ReadingNavTab = 'library' | 'my_books' | 'vocabulary';

interface AppShellProps {
  activeRoute: AppRoute;
  readingTab?: ReadingNavTab;
  isReaderOpen?: boolean;
  onNavigate: (route: AppRoute) => void;
  onOpenReadingTab?: (tab: ReadingNavTab) => void;
  children: React.ReactNode;
}

function NavTooltip({ label }: { label: string }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute left-full top-1/2 -translate-y-1/2 ml-3 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-[#1E2C4D] text-white text-xs font-medium whitespace-nowrap shadow-lg opacity-0 -translate-x-1 transition-all duration-150 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 z-50 border border-white/10"
    >
      {label}
    </span>
  );
}

function ZunoraMiniMark() {
  return (
    <svg
      viewBox="0 0 36 36"
      className="w-7 h-7"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="zunoraRailZ" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#426BFF" />
          <stop offset="55%" stopColor="#713CEB" />
          <stop offset="100%" stopColor="#9565F5" />
        </linearGradient>
      </defs>
      <path
        d="M7 9.5C7 8.12 8.12 7 9.5 7H27.2C28.88 7 29.75 9.01 28.59 10.22L16.35 23H26.5C27.88 23 29 24.12 29 25.5C29 26.88 27.88 28 26.5 28H8.8C7.12 28 6.25 25.99 7.41 24.78L19.65 12H9.5C8.12 12 7 10.88 7 9.5Z"
        fill="url(#zunoraRailZ)"
      />
    </svg>
  );
}

type DesktopNavKey = 'reading' | 'vocabulary' | 'discover' | 'conversation' | 'profile';

interface DrawerItemConfig {
  key: string;
  label: string;
  icon: typeof BookOpen;
  isActive: boolean;
  onClick: () => void;
}

export function AppShell({
  activeRoute,
  readingTab = 'library',
  isReaderOpen = false,
  onNavigate,
  onOpenReadingTab,
  children,
}: AppShellProps) {
  const { t } = useI18n();
  const { user, profile, isGuest, guestProfile } = useAuth();
  const [poppedTab, setPoppedTab] = useState<string | null>(null);
  const [drawerMounted, setDrawerMounted] = useState(false);
  const [drawerClosing, setDrawerClosing] = useState(false);
  const closeTimerRef = useRef<number | null>(null);
  const isFullBleed = activeRoute === 'conversation';

  const displayName = isGuest
    ? guestProfile?.displayName || 'Zunora'
    : profile?.displayName || user?.displayName || 'Zunora';
  const guestAvatar = isGuest ? guestProfile?.avatarDataUrl || '' : '';
  const profileHandle = isGuest
    ? guestProfile?.username
      ? `@${guestProfile.username}`
      : guestProfile?.englishLevel || ''
    : profile?.username
      ? `@${profile.username}`
      : profile?.englishLevel || '';

  const closeDrawer = useCallback(() => {
    if (!drawerMounted) return;
    setDrawerClosing(true);
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      setDrawerMounted(false);
      setDrawerClosing(false);
      closeTimerRef.current = null;
    }, 190);
  }, [drawerMounted]);

  const openDrawer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setDrawerClosing(false);
    setDrawerMounted(true);
  }, []);

  const closeDrawerImmediate = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setDrawerMounted(false);
    setDrawerClosing(false);
  }, []);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  // Close drawer cleanly whenever a book reader opens
  useEffect(() => {
    if (isReaderOpen && drawerMounted) {
      closeDrawerImmediate();
    }
  }, [isReaderOpen, drawerMounted, closeDrawerImmediate]);

  // Escape key & desktop resize handler
  useEffect(() => {
    if (!drawerMounted) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeDrawer();
      }
    };
    const onResize = () => {
      if (window.innerWidth >= 768) {
        closeDrawerImmediate();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [drawerMounted, closeDrawer, closeDrawerImmediate]);

  // Lock background scroll cleanly while mobile drawer is open
  useEffect(() => {
    if (!drawerMounted || isReaderOpen) return;
    const prevOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [drawerMounted, isReaderOpen]);

  // Desktop narrow icon-only rail items (preserved unchanged)
  const desktopItems: {
    key: DesktopNavKey;
    label: string;
    icon: typeof BookOpen;
    isActive: boolean;
    onClick: () => void;
  }[] = [
    {
      key: 'reading',
      label: t.nav.reading,
      icon: BookOpen,
      isActive: activeRoute === 'reading' && readingTab !== 'vocabulary',
      onClick: () => {
        if (onOpenReadingTab) onOpenReadingTab('library');
        else onNavigate('reading');
      },
    },
    {
      key: 'vocabulary',
      label: t.nav.vocabulary,
      icon: Bookmark,
      isActive: activeRoute === 'reading' && readingTab === 'vocabulary',
      onClick: () => {
        if (onOpenReadingTab) onOpenReadingTab('vocabulary');
        else onNavigate('reading');
      },
    },
    {
      key: 'discover',
      label: t.nav.community,
      icon: Compass,
      isActive: activeRoute === 'discover',
      onClick: () => onNavigate('discover'),
    },
    {
      key: 'conversation',
      label: t.nav.conversation,
      icon: MessageSquare,
      isActive: activeRoute === 'conversation',
      onClick: () => onNavigate('conversation'),
    },
    {
      key: 'profile',
      label: t.nav.profile,
      icon: User,
      isActive: activeRoute === 'profile',
      onClick: () => onNavigate('profile'),
    },
  ];

  // Mobile slide-out drawer items grouped clearly (8 exact destinations)
  const drawerGroups: { title?: string; items: DrawerItemConfig[] }[] = [
    {
      items: [
        {
          key: 'home',
          label: t.nav.drawerHome,
          icon: Home,
          isActive: activeRoute === 'home',
          onClick: () => onNavigate('home'),
        },
      ],
    },
    {
      title: t.nav.drawerSectionRead,
      items: [
        {
          key: 'library',
          label: t.nav.drawerLibrary,
          icon: BookOpen,
          isActive: activeRoute === 'reading' && readingTab === 'library',
          onClick: () => {
            if (onOpenReadingTab) onOpenReadingTab('library');
            else onNavigate('reading');
          },
        },
        {
          key: 'my_books',
          label: t.nav.drawerMyBooks,
          icon: Library,
          isActive: activeRoute === 'reading' && readingTab === 'my_books',
          onClick: () => {
            if (onOpenReadingTab) onOpenReadingTab('my_books');
            else onNavigate('reading');
          },
        },
        {
          key: 'vocabulary',
          label: t.nav.drawerVocabulary,
          icon: Bookmark,
          isActive: activeRoute === 'reading' && readingTab === 'vocabulary',
          onClick: () => {
            if (onOpenReadingTab) onOpenReadingTab('vocabulary');
            else onNavigate('reading');
          },
        },
      ],
    },
    {
      title: t.nav.drawerSectionConnect,
      items: [
        {
          key: 'conversation',
          label: t.nav.drawerConversations,
          icon: MessageSquare,
          isActive: activeRoute === 'conversation',
          onClick: () => onNavigate('conversation'),
        },
        {
          key: 'discover',
          label: t.nav.drawerDiscover,
          icon: Compass,
          isActive: activeRoute === 'discover',
          onClick: () => onNavigate('discover'),
        },
      ],
    },
    {
      title: t.nav.drawerSectionAccount,
      items: [
        {
          key: 'profile',
          label: t.nav.drawerProfile,
          icon: User,
          isActive: activeRoute === 'profile',
          onClick: () => onNavigate('profile'),
        },
        {
          key: 'settings',
          label: t.nav.drawerSettings,
          icon: Settings,
          isActive: activeRoute === 'settings',
          onClick: () => onNavigate('settings'),
        },
      ],
    },
  ];

  const triggerPop = (key: string, action: () => void) => {
    setPoppedTab(key);
    action();
    window.setTimeout(() => {
      setPoppedTab((curr) => (curr === key ? null : curr));
    }, 240);
  };

  const handleDrawerNavigate = (item: DrawerItemConfig) => {
    item.onClick();
    closeDrawer();
  };

  const renderHeaderAvatar = (size: 'xs' | 'sm' = 'sm') => {
    if (guestAvatar) {
      return (
        <img
          src={guestAvatar}
          alt={displayName}
          className={`${size === 'xs' ? 'w-7 h-7' : 'w-8 h-8'} rounded-full object-cover border border-slate-200 dark:border-navy-700`}
        />
      );
    }
    return (
      <UserAvatar
        name={displayName}
        userId={isGuest ? undefined : user?.uid}
        photoURL={isGuest ? undefined : profile?.photoURL || user?.photoURL || undefined}
        hasCustomAvatar={isGuest ? false : profile?.hasCustomAvatar}
        avatarUpdatedAt={isGuest ? undefined : profile?.avatarUpdatedAt}
        size={size === 'xs' ? 'xs' : 'sm'}
        className={size === 'sm' ? 'scale-[0.9]' : ''}
      />
    );
  };

  const drawerOpen = drawerMounted && !drawerClosing;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090D18] text-slate-900 dark:text-[#F5F6FA]">
      {/* Desktop Narrow Icon-Only Navigation Rail (preserved unchanged, hidden on mobile) */}
      <aside
        aria-label="Sidebar navigation"
        className="hidden md:flex md:flex-col md:fixed md:inset-y-0 md:left-0 md:w-[64px] z-40 border-r border-slate-200/80 dark:border-navy-700/80 bg-white dark:bg-[#0C1222]"
      >
        {/* Top Compact Brand Mark → Reading-First Home Hub */}
        <div className="h-16 flex items-center justify-center shrink-0 border-b border-slate-100/80 dark:border-navy-800/70">
          <button
            type="button"
            onClick={() => triggerPop('home', () => onNavigate('home'))}
            aria-label={`Zunora — ${t.nav.home}`}
            aria-current={activeRoute === 'home' ? 'page' : undefined}
            className={`group relative w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer transition-transform duration-200 hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#713CEB] ${
              activeRoute === 'home'
                ? 'bg-gradient-to-br from-[#315BDB]/12 to-[#713CEB]/14 dark:from-[#426BFF]/18 dark:to-[#713CEB]/20'
                : ''
            }`}
          >
            <ZunoraMiniMark />
            <NavTooltip label={`Zunora · ${t.nav.home}`} />
          </button>
        </div>

        {/* Primary Icon-Only Nav Items (Reading-First order) */}
        <nav className="flex-1 py-4 px-2 flex flex-col items-center gap-1.5">
          {desktopItems.map((item) => {
            const Icon = item.icon;
            const active = item.isActive;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => triggerPop(item.key, item.onClick)}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                className={`group relative w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#713CEB] ${
                  active
                    ? 'bg-gradient-to-br from-[#315BDB]/14 to-[#713CEB]/14 dark:from-[#426BFF]/20 dark:to-[#713CEB]/22 text-[#315BDB] dark:text-[#A882FA]'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100/90 dark:hover:bg-navy-800/80 hover:text-slate-900 dark:hover:text-[#F5F6FA]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="animate-nav-indicator zunora-accent-bar-v absolute -left-2 top-1/2 -translate-y-1/2 w-[3px] h-6 rounded-r-full"
                  />
                )}
                <Icon
                  className={`w-[20px] h-[20px] shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                    active ? 'text-[#426BFF] dark:text-[#9565F5]' : ''
                  } ${poppedTab === item.key ? 'animate-icon-pop' : ''}`}
                  strokeWidth={active ? 2.15 : 1.75}
                />
                <NavTooltip label={item.label} />
              </button>
            );
          })}
        </nav>

        {/* Bottom Settings Icon Anchor */}
        <div className="py-4 px-2 border-t border-slate-200/80 dark:border-navy-700/70 flex items-center justify-center shrink-0">
          <button
            type="button"
            onClick={() => triggerPop('settings', () => onNavigate('settings'))}
            aria-label={t.nav.settings}
            aria-current={activeRoute === 'settings' ? 'page' : undefined}
            className={`group relative w-11 h-11 rounded-xl flex items-center justify-center transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#713CEB] ${
              activeRoute === 'settings'
                ? 'bg-gradient-to-br from-[#315BDB]/14 to-[#713CEB]/14 dark:from-[#426BFF]/20 dark:to-[#713CEB]/22 text-[#315BDB] dark:text-[#A882FA]'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100/90 dark:hover:bg-navy-800/80 hover:text-slate-900 dark:hover:text-[#F5F6FA]'
            }`}
          >
            {activeRoute === 'settings' && (
              <span
                aria-hidden="true"
                className="animate-nav-indicator zunora-accent-bar-v absolute -left-2 top-1/2 -translate-y-1/2 w-[3px] h-6 rounded-r-full"
              />
            )}
            <Settings
              className={`w-[20px] h-[20px] shrink-0 transition-transform duration-300 group-hover:rotate-45 ${
                activeRoute === 'settings' ? 'text-[#426BFF] dark:text-[#9565F5]' : ''
              } ${poppedTab === 'settings' ? 'animate-icon-pop' : ''}`}
              strokeWidth={activeRoute === 'settings' ? 2.15 : 1.75}
            />
            <NavTooltip label={t.nav.settings} />
          </button>
        </div>
      </aside>

      {/* Mobile Compact Top Header (hidden on desktop and while reading a book) */}
      {!isReaderOpen && (
        <header className="md:hidden sticky top-0 z-30 pt-[env(safe-area-inset-top)] border-b border-slate-200/80 dark:border-navy-700/80 bg-white/92 dark:bg-[#0B1020]/92 backdrop-blur-md">
          <div className="h-14 px-3.5 flex items-center justify-between gap-2">
            {/* Left: Zunora Logo */}
            <button
              type="button"
              onClick={() => triggerPop('home', () => onNavigate('home'))}
              aria-label={`Zunora — ${t.nav.home}`}
              className="min-h-[44px] flex items-center whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#713CEB] rounded-lg px-0.5"
            >
              <ZunoraLogo size="xs" className="!w-[86px]" />
            </button>

            {/* Right: Hamburger Menu Button + Profile Avatar */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={openDrawer}
                aria-label={t.nav.menuOpen}
                aria-expanded={drawerOpen}
                aria-controls="mobile-nav-drawer"
                className="w-11 h-11 rounded-xl flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#713CEB]"
              >
                <Menu className="w-[21px] h-[21px]" strokeWidth={1.9} />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('profile')}
                aria-label={t.nav.drawerProfile}
                aria-current={activeRoute === 'profile' ? 'page' : undefined}
                className={`w-11 h-11 rounded-full flex items-center justify-center transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#713CEB] ${
                  activeRoute === 'profile'
                    ? 'ring-2 ring-[#713CEB] dark:ring-[#9565F5] ring-offset-2 ring-offset-white dark:ring-offset-[#0B1020]'
                    : 'hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                }`}
              >
                {renderHeaderAvatar('sm')}
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Mobile Slide-Out Navigation Drawer */}
      {drawerMounted && !isReaderOpen && (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label={t.nav.menuTitle}
          className="md:hidden fixed inset-0 z-[60] flex justify-end"
        >
          {/* Dimmed backdrop */}
          <button
            type="button"
            aria-label={t.nav.menuClose}
            onClick={closeDrawer}
            className={`absolute inset-0 bg-[#04070F]/65 backdrop-blur-[2px] cursor-default ${
              drawerClosing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'
            }`}
          />

          {/* Drawer surface */}
          <aside
            className={`relative z-10 h-[100dvh] w-[286px] max-w-[84vw] flex flex-col bg-white dark:bg-[#0B1020] border-l border-slate-200/80 dark:border-white/[0.08] shadow-2xl pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] ${
              drawerClosing ? 'animate-drawer-out' : 'animate-drawer-in'
            }`}
          >
            {/* Subtle top blue-to-purple hairline */}
            <div aria-hidden="true" className="zunora-accent-bar h-[2px] w-full shrink-0 opacity-85" />

            {/* Drawer header */}
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-200/70 dark:border-white/[0.06] shrink-0">
              <ZunoraLogo size="xs" className="!w-[84px]" />
              <button
                type="button"
                onClick={closeDrawer}
                aria-label={t.nav.menuClose}
                className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] active:scale-95 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#713CEB]"
              >
                <X className="w-5 h-5" strokeWidth={1.9} />
              </button>
            </div>

            {/* Compact user identity strip (informational) */}
            <div className="px-4 py-3.5 border-b border-slate-200/70 dark:border-white/[0.06] flex items-center gap-3 shrink-0 bg-slate-50/70 dark:bg-[#0F162B]/60">
              {renderHeaderAvatar('sm')}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-[#F5F6FA] truncate leading-tight">
                  {displayName}
                </p>
                {profileHandle && (
                  <p className="text-[11px] font-mono text-[#315BDB] dark:text-[#9565F5] truncate mt-0.5 leading-tight">
                    {profileHandle}
                  </p>
                )}
              </div>
            </div>

            {/* Navigation items */}
            <nav
              aria-label={t.nav.menuTitle}
              className="flex-1 overflow-y-auto overscroll-y-contain px-3 py-3 space-y-4"
            >
              {drawerGroups.map((group, gIdx) => (
                <div
                  key={group.title ?? `group-${gIdx}`}
                  className={
                    gIdx > 0
                      ? 'pt-3 border-t border-slate-200/70 dark:border-white/[0.06] space-y-1'
                      : 'space-y-1'
                  }
                >
                  {group.title && (
                    <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                      {group.title}
                    </p>
                  )}
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = item.isActive;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => handleDrawerNavigate(item)}
                        aria-current={active ? 'page' : undefined}
                        className={`relative w-full min-h-[46px] px-3.5 rounded-xl flex items-center gap-3.5 text-left transition-all duration-150 active:scale-[0.985] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#713CEB] ${
                          active
                            ? 'bg-gradient-to-r from-[#315BDB]/14 via-[#5B4CE6]/12 to-[#713CEB]/10 dark:from-[#426BFF]/22 dark:via-[#6348F0]/18 dark:to-[#9565F5]/10 text-[#2545B8] dark:text-white font-semibold'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100/90 dark:hover:bg-white/[0.05] hover:text-slate-900 dark:hover:text-white font-medium'
                        }`}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="animate-nav-indicator zunora-accent-bar-v absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 rounded-r-full"
                          />
                        )}
                        <Icon
                          className={`w-[19px] h-[19px] shrink-0 ${
                            active
                              ? 'text-[#315BDB] dark:text-[#9565F5]'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                          strokeWidth={active ? 2.2 : 1.75}
                        />
                        <span className="text-[14px] truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Canvas */}
      <div
        className={`md:pl-[64px] flex flex-col ${
          isFullBleed ? 'md:h-[100dvh] md:overflow-hidden' : 'min-h-screen'
        }`}
      >
        {isFullBleed ? (
          <main className="flex-1 w-full min-h-0 flex flex-col">
            <div className="flex-1 min-h-0 flex flex-col">
              {children}
            </div>
          </main>
        ) : (
          <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 pt-5 sm:pt-10 pb-10 md:pb-14">
            <div key={activeRoute} className="animate-page-enter">
              {children}
            </div>
          </main>
        )}
      </div>
    </div>
  );
}
