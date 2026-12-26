import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Loader2, RotateCcw, Search, Users, X } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext.tsx';
import {
  fetchAcceptedFriendsPage,
  FriendsPageCursor,
  INITIAL_FRIENDS_CURSOR,
} from '../../firebase/socialService.ts';
import { PublicProfile } from '../../types/user.ts';
import { getCountryFlag, isUserOnline } from '../../utils/countries.ts';
import { formatUsernameDisplay, normalizeUsername } from '../../utils/username.ts';
import { UserAvatar } from '../common/UserAvatar.tsx';

interface FriendsListModalProps {
  open: boolean;
  targetUid: string | null;
  targetName?: string;
  isOwnProfile: boolean;
  totalCount: number | null;
  onClose: () => void;
  onSelectFriend: (friend: PublicProfile) => void;
}

const PAGE_SIZE = 20;

export function FriendsListModal({
  open,
  targetUid,
  targetName,
  isOwnProfile,
  totalCount,
  onClose,
  onSelectFriend,
}: FriendsListModalProps) {
  const { t } = useI18n();

  const [friends, setFriends] = useState<PublicProfile[]>([]);
  const [cursor, setCursor] = useState<FriendsPageCursor>(INITIAL_FRIENDS_CURSOR);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [search, setSearch] = useState('');
  const [closing, setClosing] = useState(false);

  const loadedIdsRef = useRef<Set<string>>(new Set());

  const handleClose = useCallback(() => {
    setClosing(true);
  }, []);

  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => {
      setClosing(false);
      onClose();
    }, 170);
    return () => window.clearTimeout(timer);
  }, [closing, onClose]);

  const loadFirstPage = useCallback(async (uid: string) => {
    setLoading(true);
    setError(false);
    setFriends([]);
    setSearch('');
    loadedIdsRef.current = new Set();
    try {
      const page = await fetchAcceptedFriendsPage(
        uid,
        INITIAL_FRIENDS_CURSOR,
        PAGE_SIZE,
        new Set(),
      );
      page.friends.forEach((f) => loadedIdsRef.current.add(f.userId));
      setFriends(page.friends);
      setCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open || !targetUid) return;
    setClosing(false);
    void loadFirstPage(targetUid);
  }, [loadFirstPage, open, targetUid]);

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleClose, open]);

  const handleLoadMore = async () => {
    if (!targetUid || loadingMore || !hasMore) return;
    setLoadingMore(true);
    setError(false);
    try {
      const page = await fetchAcceptedFriendsPage(
        targetUid,
        cursor,
        PAGE_SIZE,
        loadedIdsRef.current,
      );
      page.friends.forEach((f) => loadedIdsRef.current.add(f.userId));
      setFriends((prev) => [...prev, ...page.friends]);
      setCursor(page.nextCursor);
      setHasMore(page.hasMore);
    } catch {
      setError(true);
    } finally {
      setLoadingMore(false);
    }
  };

  const filteredFriends = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qHandle = normalizeUsername(search);
    if (!q) return friends;
    return friends.filter((f) => {
      const name = (f.displayName || '').toLowerCase();
      const country = (f.country || '').toLowerCase();
      const handle = f.usernameLower || '';
      return (
        name.includes(q) ||
        country.includes(q) ||
        (qHandle.length > 0 && handle.includes(qHandle))
      );
    });
  }, [friends, search]);

  if (!open || !targetUid) return null;

  const displayCount = totalCount !== null ? totalCount : friends.length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.profile.friendsListTitle}
      className={`fixed inset-0 z-50 flex items-center justify-center sm:p-4 bg-black/65 backdrop-blur-sm ${
        closing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'
      }`}
      onClick={handleClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full h-full sm:h-auto sm:max-h-[82vh] sm:max-w-md sm:rounded-2xl border-0 sm:border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 flex flex-col overflow-hidden ${
          closing ? 'animate-modal-exit' : 'animate-modal-enter'
        }`}
      >
        {/* Header — Mobile Back Arrow / Desktop Close X */}
        <header className="h-14 px-4 border-b border-slate-200/80 dark:border-navy-700/80 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={handleClose}
              aria-label={t.profile.backToApp}
              className="sm:hidden w-9 h-9 -ml-2 rounded-lg flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800 cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                  {t.profile.friendsListTitle}
                </h2>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {displayCount}
                </span>
              </div>
              {targetName && !isOwnProfile && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {targetName}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label={t.discover.close}
            className="hidden sm:flex w-8 h-8 rounded-lg items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-navy-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Search Input */}
        <div className="px-4 py-3 border-b border-slate-100 dark:border-navy-800 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.profile.friendsListSearch}
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-slate-100 dark:bg-navy-950 border border-transparent focus:border-blue-500 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Friends Stream */}
        <div className="flex-1 overflow-y-auto px-2 py-2 min-h-[260px] pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:pb-2">
          {loading && (
            <div className="p-2 space-y-2.5">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div key={idx} className="flex items-center gap-3 px-2 py-2">
                  <div className="w-11 h-11 rounded-full bg-slate-100 dark:bg-navy-800 animate-skeleton shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3.5 w-32 rounded bg-slate-100 dark:bg-navy-800 animate-skeleton" />
                    <div className="h-2.5 w-24 rounded bg-slate-100 dark:bg-navy-800/80 animate-skeleton" />
                  </div>
                  <div className="h-8 w-20 rounded-lg bg-slate-100 dark:bg-navy-800 animate-skeleton shrink-0" />
                </div>
              ))}
            </div>
          )}

          {!loading && error && friends.length === 0 && (
            <div className="h-full min-h-[220px] flex flex-col items-center justify-center p-6 text-center gap-3">
              <p className="text-sm text-slate-600 dark:text-slate-300">
                {t.profile.friendsListError}
              </p>
              <button
                type="button"
                onClick={() => void loadFirstPage(targetUid)}
                className="h-9 px-4 rounded-xl border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-xs font-medium text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.profile.friendsListRetry}</span>
              </button>
            </div>
          )}

          {!loading && !error && friends.length === 0 && (
            <div className="h-full min-h-[220px] flex flex-col items-center justify-center p-6 text-center gap-2.5">
              <div className="w-11 h-11 rounded-2xl bg-slate-100 dark:bg-navy-800 flex items-center justify-center text-slate-400">
                <Users className="w-5 h-5" />
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-[240px]">
                {isOwnProfile ? t.profile.friendsListEmpty : t.profile.friendsListEmptyOther}
              </p>
            </div>
          )}

          {!loading && friends.length > 0 && filteredFriends.length === 0 && (
            <div className="py-12 px-6 text-center">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.profile.friendsListNoResults}
              </p>
            </div>
          )}

          {!loading && filteredFriends.length > 0 && (
            <ul className="space-y-0.5">
              {filteredFriends.map((friend) => {
                const online = isUserOnline(friend.lastSeenAt, friend.showOnlineStatus);
                return (
                  <li
                    key={friend.userId}
                    className="group flex items-center gap-3 px-2.5 py-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-navy-850/80 transition-colors animate-msg-enter"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectFriend(friend)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <UserAvatar
                        name={friend.displayName}
                        userId={friend.userId}
                        photoURL={friend.photoURL}
                        hasCustomAvatar={friend.hasCustomAvatar}
                        avatarUpdatedAt={friend.avatarUpdatedAt}
                        isOnline={online}
                        size="md"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {friend.displayName}
                        </p>
                        {friend.username && (
                          <p className="font-mono text-[11px] text-blue-600 dark:text-blue-400 truncate">
                            {formatUsernameDisplay(friend.username)}
                          </p>
                        )}
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {getCountryFlag(friend.country)}{' '}
                          {friend.country || t.discover.noCountry}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectFriend(friend)}
                      className="h-8 px-3 rounded-lg border border-slate-200 dark:border-navy-700 hover:border-blue-400 dark:hover:border-blue-500/60 hover:bg-blue-600/5 dark:hover:bg-blue-500/10 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-all active:scale-95 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {t.profile.friendsListViewProfile}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Progressive Pagination Trigger */}
          {!loading && hasMore && (
            <div className="pt-2 pb-1 px-2 flex justify-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => void handleLoadMore()}
                className="w-full h-9 rounded-xl border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 disabled:opacity-60 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                {loadingMore ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{t.profile.friendsListLoadingMore}</span>
                  </>
                ) : (
                  <span>{t.profile.friendsListLoadMore}</span>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
