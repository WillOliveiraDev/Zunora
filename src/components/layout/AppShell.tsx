import React, { useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Compass,
  MessageSquare,
  Settings,
  User,
} from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext.tsx';
import { AppRoute } from '../../types/user.ts';
import { ZunoraLogo } from '../brand/ZunoraLogo.tsx';

export type ReadingNavTab = 'library' | 'vocabulary';

interface AppShellProps {
  activeRoute: AppRoute;
  readingTab?: ReadingNavTab;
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

type NavKey = 'reading' | 'vocabulary' | 'discover' | 'conversation' | 'profile';

export function AppShell({
  activeRoute,
  readingTab = 'library',
  onNavigate,
  onOpenReadingTab,
  children,
}: AppShellProps) {
  const { t } = useI18n();
  const [poppedTab, setPoppedTab] = useState<string | null>(null);
  const isFullBleed = activeRoute === 'conversation';

  // Reading-First visual hierarchy:
  // 1. Reading · 2. My Vocabulary · 3. Community · 4. Conversation · 5. Profile
  const primaryItems: {
    key: NavKey;
    label: string;
    mobileLabel: string;
    icon: typeof BookOpen;
    isActive: boolean;
    onClick: () => void;
  }[] = [
    {
      key: 'reading',
      label: t.nav.reading,
      mobileLabel: t.nav.reading,
      icon: BookOpen,
      isActive: activeRoute === 'reading' && readingTab === 'library',
      onClick: () => {
        if (onOpenReadingTab) onOpenReadingTab('library');
        else onNavigate('reading');
      },
    },
    {
      key: 'vocabulary',
      label: t.nav.vocabulary,
      mobileLabel: t.nav.vocabularyShort,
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
      mobileLabel: t.nav.community,
      icon: Compass,
      isActive: activeRoute === 'discover',
      onClick: () => onNavigate('discover'),
    },
    {
      key: 'conversation',
      label: t.nav.conversation,
      mobileLabel: t.nav.conversationShort,
      icon: MessageSquare,
      isActive: activeRoute === 'conversation',
      onClick: () => onNavigate('conversation'),
    },
    {
      key: 'profile',
      label: t.nav.profile,
      mobileLabel: t.nav.profile,
      icon: User,
      isActive: activeRoute === 'profile',
      onClick: () => onNavigate('profile'),
    },
  ];

  const triggerPop = (key: string, action: () => void) => {
    setPoppedTab(key);
    action();
    window.setTimeout(() => {
      setPoppedTab((curr) => (curr === key ? null : curr));
    }, 240);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090D18] text-slate-900 dark:text-[#F5F6FA]">
      {/* Desktop Narrow Icon-Only Navigation Rail (hidden on mobile) */}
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
          {primaryItems.map((item) => {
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

      {/* Mobile Compact Top Bar (hidden on desktop) */}
      <header className="md:hidden sticky top-0 z-30 h-[66px] px-4 flex items-center justify-between border-b border-slate-200/80 dark:border-navy-700/80 bg-white/90 dark:bg-[#0C1222]/90 backdrop-blur-md">
        <button
          type="button"
          onClick={() => triggerPop('home', () => onNavigate('home'))}
          aria-label={`Zunora — ${t.nav.home}`}
          className="flex items-center whitespace-nowrap shrink-0 cursor-pointer active:scale-[0.98] transition-transform"
        >
          <ZunoraLogo size="xs" />
        </button>

        <button
          type="button"
          onClick={() => triggerPop('settings', () => onNavigate('settings'))}
          aria-label={t.nav.settings}
          className={`w-11 h-11 rounded-lg flex items-center justify-center transition-colors active:scale-95 ${
            activeRoute === 'settings'
              ? 'text-[#426BFF] dark:text-[#9565F5]'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          <Settings
            className={`w-[19px] h-[19px] ${
              poppedTab === 'settings' ? 'animate-icon-pop' : ''
            }`}
          />
        </button>
      </header>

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
          <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 pt-6 sm:pt-10 pb-28 md:pb-14">
            <div key={activeRoute} className="animate-page-enter">
              {children}
            </div>
          </main>
        )}
      </div>

      {/* Mobile Fixed Bottom Navigation (5 items in Reading-First order, hidden on desktop) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 dark:border-navy-700 bg-white/95 dark:bg-[#0C1222]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 h-16">
          {primaryItems.map((item) => {
            const Icon = item.icon;
            const active = item.isActive;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => triggerPop(item.key, item.onClick)}
                className={`relative min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors duration-150 active:scale-95 ${
                  active
                    ? 'text-[#315BDB] dark:text-[#9565F5]'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`zunora-accent-bar absolute top-0 left-1/2 -translate-x-1/2 h-[2px] w-8 rounded-full transition-opacity duration-200 ${
                    active ? 'opacity-100' : 'opacity-0'
                  }`}
                />
                <Icon
                  className={`w-[19px] h-[19px] ${
                    poppedTab === item.key ? 'animate-icon-pop' : ''
                  }`}
                  strokeWidth={active ? 2.2 : 1.75}
                />
                <span className="text-[10px] font-medium whitespace-nowrap truncate max-w-[68px]">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
