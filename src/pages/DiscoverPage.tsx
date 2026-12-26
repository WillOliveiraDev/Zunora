import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Compass,
  Lock,
  MessageSquare,
  RotateCcw,
  Search,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useI18n } from '../contexts/I18nContext.tsx';
import {
  computeMatchScore,
  fetchDiscoverProfiles,
  fetchProfileByUsername,
  fetchPublicProfileById,
} from '../firebase/profileService.ts';
import {
  formatUsernameDisplay,
  normalizeUsername,
  validateUsername,
} from '../utils/username.ts';
import {
  blockUser,
  classifySocialError,
  deleteFriendRequest,
  getOrCreateConversation,
  respondToFriendRequest,
  sendFriendRequest,
  subscribeToBlocks,
  subscribeToFriendRequests,
  unblockUser,
} from '../firebase/socialService.ts';
import {
  AvailabilityStatus,
  CEFR_LEVELS,
  Conversation,
  COUNTRIES,
  FriendRequest,
  PublicProfile,
  SUGGESTED_INTERESTS,
  UserBlock,
} from '../types/user.ts';
import { getCountryFlag, isUserOnline, makeSortedPairId } from '../utils/countries.ts';
import {
  getLanguageDisplayLabel,
  isSameLanguage,
  SUPPORTED_LANGUAGES,
} from '../utils/languages.ts';
import { Reveal } from '../components/common/Reveal.tsx';
import { Toast } from '../components/common/Toast.tsx';
import { UserAvatar } from '../components/common/UserAvatar.tsx';
import { UserProfileModal } from '../components/social/UserProfileModal.tsx';

interface DiscoverPageProps {
  onOpenConversation: (
    conversationId: string,
    partner: PublicProfile,
    conversation?: Conversation,
  ) => void;
}

export function DiscoverPage({ onOpenConversation }: DiscoverPageProps) {
  const { user, profile } = useAuth();
  const { t } = useI18n();

  const [tab, setTab] = useState<'explore' | 'friends' | 'requests'>('explore');
  const [people, setPeople] = useState<PublicProfile[]>([]);
  const [extraProfiles, setExtraProfiles] = useState<Record<string, PublicProfile>>({});
  const [loading, setLoading] = useState(true);
  const [incomingReqs, setIncomingReqs] = useState<FriendRequest[]>([]);
  const [outgoingReqs, setOutgoingReqs] = useState<FriendRequest[]>([]);
  const [blocks, setBlocks] = useState<UserBlock[]>([]);

  const [nameQuery, setNameQuery] = useState('');
  const [country, setCountry] = useState('');
  const [nativeLanguage, setNativeLanguage] = useState('');
  const [level, setLevel] = useState('');
  const [interest, setInterest] = useState('');
  const [availability, setAvailability] = useState<'' | AvailabilityStatus>('');

  const [selectedProfile, setSelectedProfile] = useState<PublicProfile | null>(null);
  const [sendingReqUids, setSendingReqUids] = useState<Set<string>>(() => new Set());
  const [optimisticSentUids, setOptimisticSentUids] = useState<Set<string>>(() => new Set());
  const [openingChatUid, setOpeningChatUid] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fetchedExtraRef = useRef<Set<string>>(new Set());

  const uid = user?.uid ?? '';

  useEffect(() => {
    if (!uid) return;
    let active = true;
    setLoading(true);
    void fetchDiscoverProfiles(uid)
      .then((list) => {
        if (active) setPeople(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [uid]);

  useEffect(() => {
    if (!uid) return;
    const unsubReqs = subscribeToFriendRequests(uid, (incoming, outgoing) => {
      setIncomingReqs(incoming);
      setOutgoingReqs(outgoing);
      setOptimisticSentUids((prev) => {
        if (prev.size === 0) return prev;
        const next = new Set(prev);
        outgoing.forEach((r) => next.delete(r.toUid));
        incoming.forEach((r) => next.delete(r.fromUid));
        return next;
      });
    });
    const unsubBlocks = subscribeToBlocks(uid, setBlocks);
    return () => {
      unsubReqs();
      unsubBlocks();
    };
  }, [uid]);

  // Fetch any friend/request user profile not yet loaded in the initial Discover page
  useEffect(() => {
    if (!uid) return;
    const known = new Set(people.map((p) => p.userId));
    Object.keys(extraProfiles).forEach((id) => known.add(id));

    const missing = new Set<string>();
    incomingReqs.forEach((r) => {
      if (r.fromUid !== uid && !known.has(r.fromUid) && !fetchedExtraRef.current.has(r.fromUid)) {
        missing.add(r.fromUid);
      }
    });
    outgoingReqs.forEach((r) => {
      if (r.toUid !== uid && !known.has(r.toUid) && !fetchedExtraRef.current.has(r.toUid)) {
        missing.add(r.toUid);
      }
    });

    if (missing.size === 0) return;
    missing.forEach((id) => fetchedExtraRef.current.add(id));
    void Promise.all(Array.from(missing).map((id) => fetchPublicProfileById(id))).then((res) => {
      setExtraProfiles((prev) => {
        const next = { ...prev };
        res.forEach((p) => {
          if (p) next[p.userId] = p;
        });
        return next;
      });
    });
  }, [extraProfiles, incomingReqs, outgoingReqs, people, uid]);

  // Direct exact lookup when searching by @username outside initial directory page
  useEffect(() => {
    if (!uid) return;
    const cleaned = normalizeUsername(nameQuery);
    const check = validateUsername(cleaned);
    if (!check.valid) return;

    const alreadyLocal =
      people.some((p) => p.usernameLower === check.normalized) ||
      Object.values(extraProfiles).some((p) => p.usernameLower === check.normalized);
    if (alreadyLocal) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      void fetchProfileByUsername(check.normalized).then((found) => {
        if (cancelled || !found || found.userId === uid) return;
        setExtraProfiles((prev) => ({ ...prev, [found.userId]: found }));
      });
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [extraProfiles, nameQuery, people, uid]);

  const profileById = useMemo(() => {
    const map: Record<string, PublicProfile> = { ...extraProfiles };
    people.forEach((p) => {
      map[p.userId] = p;
    });
    return map;
  }, [extraProfiles, people]);

  const allDiscoverablePeople = useMemo(() => {
    const map = new Map<string, PublicProfile>();
    people.forEach((p) => map.set(p.userId, p));
    Object.values(extraProfiles).forEach((p) => {
      if (p.userId !== uid && p.onboardingCompleted) {
        map.set(p.userId, p);
      }
    });
    return Array.from(map.values());
  }, [extraProfiles, people, uid]);

  const blockedSet = useMemo(() => new Set(blocks.map((b) => b.blockedId)), [blocks]);

  const getRelationship = (targetUid: string) => {
    const incomingReq = incomingReqs.find((r) => r.fromUid === targetUid);
    const outgoingReq = outgoingReqs.find((r) => r.toUid === targetUid);
    const isFriend =
      incomingReq?.status === 'accepted' || outgoingReq?.status === 'accepted';
    const isPendingSent =
      !isFriend &&
      (outgoingReq?.status === 'pending' || optimisticSentUids.has(targetUid));
    return { incomingReq, outgoingReq, isFriend, isPendingSent };
  };

  const pendingIncoming = useMemo(() => {
    return incomingReqs
      .filter((r) => r.status === 'pending' && !blockedSet.has(r.fromUid))
      .map((req) => ({ req, person: profileById[req.fromUid] }))
      .filter((item): item is { req: FriendRequest; person: PublicProfile } => Boolean(item.person));
  }, [blockedSet, incomingReqs, profileById]);

  const pendingOutgoing = useMemo(() => {
    return outgoingReqs
      .filter((r) => r.status === 'pending' && !blockedSet.has(r.toUid))
      .map((req) => ({ req, person: profileById[req.toUid] }))
      .filter((item): item is { req: FriendRequest; person: PublicProfile } => Boolean(item.person));
  }, [blockedSet, outgoingReqs, profileById]);

  const friendsList = useMemo(() => {
    const seen = new Set<string>();
    const items: { req: FriendRequest; person: PublicProfile }[] = [];
    incomingReqs.forEach((req) => {
      if (req.status === 'accepted' && !blockedSet.has(req.fromUid) && !seen.has(req.fromUid)) {
        const person = profileById[req.fromUid];
        if (person) {
          seen.add(req.fromUid);
          items.push({ req, person });
        }
      }
    });
    outgoingReqs.forEach((req) => {
      if (req.status === 'accepted' && !blockedSet.has(req.toUid) && !seen.has(req.toUid)) {
        const person = profileById[req.toUid];
        if (person) {
          seen.add(req.toUid);
          items.push({ req, person });
        }
      }
    });
    return items;
  }, [blockedSet, incomingReqs, outgoingReqs, profileById]);

  const visiblePeople = useMemo(() => {
    return allDiscoverablePeople.filter((p) => !blockedSet.has(p.userId));
  }, [allDiscoverablePeople, blockedSet]);

  const hasFilters = Boolean(
    nameQuery.trim() || country || nativeLanguage || level || interest || availability,
  );

  const filteredPeople = useMemo(() => {
    const q = nameQuery.trim().toLowerCase();
    const qClean = normalizeUsername(nameQuery);
    return visiblePeople.filter((p) => {
      if (q) {
        const nameMatch = p.displayName.toLowerCase().includes(q);
        const userMatch = p.usernameLower
          ? p.usernameLower.includes(qClean)
          : false;
        if (!nameMatch && !userMatch) return false;
      }
      if (country && p.country !== country) return false;
      if (nativeLanguage && !isSameLanguage(p.nativeLanguage, nativeLanguage)) return false;
      if (level && p.englishLevel !== level) return false;
      if (availability && p.availability !== availability) return false;
      if (
        interest &&
        !p.interests.some((item) => item.toLowerCase() === interest.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [availability, country, interest, level, nameQuery, nativeLanguage, visiblePeople]);

  const recommended = useMemo(() => {
    if (!profile || hasFilters) return [];
    return [...visiblePeople]
      .map((p) => ({ person: p, score: computeMatchScore(profile, p) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  }, [hasFilters, profile, visiblePeople]);

  const getSocialErrorText = (err: unknown): string => {
    const code = classifySocialError(err);
    if (code === 'self_action') return t.discover.cannotAddSelfError;
    if (code === 'already_pending') return t.discover.alreadyPendingError;
    if (code === 'already_friends') return t.discover.alreadyFriendsError;
    if (code === 'permission_denied') return t.discover.actionPermissionError;
    return t.auth.errorGeneric;
  };

  const handleStartChat = async (partner: PublicProfile) => {
    if (!uid || openingChatUid === partner.userId) return;
    if (partner.userId === uid) {
      setToast({ type: 'error', text: t.discover.cannotAddSelfError });
      return;
    }
    const { isFriend } = getRelationship(partner.userId);
    if (partner.messagePrivacy === 'friends' && !isFriend) {
      setToast({ type: 'error', text: t.conversation.friendsOnlyError });
      return;
    }
    setOpeningChatUid(partner.userId);
    try {
      const conv = await getOrCreateConversation(uid, partner.userId);
      onOpenConversation(conv.conversationId, partner, conv);
    } catch (err) {
      setToast({ type: 'error', text: getSocialErrorText(err) });
    } finally {
      setOpeningChatUid(null);
    }
  };

  const handleSendRequest = async (toUid: string) => {
    if (!uid || sendingReqUids.has(toUid)) return;
    if (toUid === uid) {
      setToast({ type: 'error', text: t.discover.cannotAddSelfError });
      return;
    }
    const { isFriend, incomingReq, outgoingReq } = getRelationship(toUid);
    if (isFriend) {
      setToast({ type: 'error', text: t.discover.alreadyFriendsError });
      return;
    }
    if (outgoingReq?.status === 'pending' || incomingReq?.status === 'pending') {
      setToast({ type: 'error', text: t.discover.alreadyPendingError });
      return;
    }

    setSendingReqUids((prev) => new Set(prev).add(toUid));
    try {
      await sendFriendRequest(uid, toUid);
      setOptimisticSentUids((prev) => new Set(prev).add(toUid));
      setToast({ type: 'success', text: t.discover.requestSentToast });
    } catch (err) {
      setToast({ type: 'error', text: getSocialErrorText(err) });
    } finally {
      setSendingReqUids((prev) => {
        const next = new Set(prev);
        next.delete(toUid);
        return next;
      });
    }
  };

  const handleAccept = async (requestId: string) => {
    try {
      await respondToFriendRequest(requestId, 'accepted');
      setToast({ type: 'success', text: t.discover.requestAcceptedToast });
    } catch (err) {
      setToast({ type: 'error', text: getSocialErrorText(err) });
    }
  };

  const handleDecline = async (requestId: string) => {
    try {
      await respondToFriendRequest(requestId, 'declined');
    } catch (err) {
      setToast({ type: 'error', text: getSocialErrorText(err) });
    }
  };

  const handleRemoveOrCancel = async (requestId: string, kind: 'cancel' | 'remove' = 'cancel') => {
    try {
      await deleteFriendRequest(requestId);
      setOptimisticSentUids((prev) => {
        if (prev.size === 0) return prev;
        const next = new Set(prev);
        prev.forEach((otherUid) => {
          if (makeSortedPairId(uid, otherUid) === requestId) {
            next.delete(otherUid);
          }
        });
        return next;
      });
      setToast({
        type: 'success',
        text: kind === 'remove' ? t.discover.friendRemovedToast : t.discover.requestCancelledToast,
      });
    } catch (err) {
      setToast({ type: 'error', text: getSocialErrorText(err) });
    }
  };

  const handleToggleBlock = async (targetUid: string, currentlyBlocked: boolean) => {
    if (!uid) return;
    try {
      if (currentlyBlocked) {
        await unblockUser(uid, targetUid);
      } else {
        await blockUser(uid, targetUid);
        setToast({ type: 'success', text: t.discover.blockedToast });
        setSelectedProfile(null);
      }
    } catch {
      setToast({ type: 'error', text: t.auth.errorGeneric });
    }
  };

  const countSharedInterests = (candidate: PublicProfile): number => {
    if (!profile) return 0;
    const mine = new Set(profile.interests.map((i) => i.toLowerCase()));
    return candidate.interests.filter((i) => mine.has(i.toLowerCase())).length;
  };

  const renderPersonCard = (person: PublicProfile, delay = 0) => {
    const { incomingReq, isFriend, isPendingSent } = getRelationship(person.userId);
    const isSendingReq = sendingReqUids.has(person.userId);
    const isOpeningChat = openingChatUid === person.userId;
    const online = isUserOnline(person.lastSeenAt, person.showOnlineStatus);
    const shared = countSharedInterests(person);
    const chatLocked = person.messagePrivacy === 'friends' && !isFriend;

    return (
      <Reveal key={person.userId} delayMs={delay}>
        <article className="surface-interactive h-full rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-5 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-start gap-3.5">
              <UserAvatar
                name={person.displayName}
                userId={person.userId}
                photoURL={person.photoURL}
                hasCustomAvatar={person.hasCustomAvatar}
                avatarUpdatedAt={person.avatarUpdatedAt}
                isOnline={online}
                size="md"
              />
              <div className="min-w-0 flex-1 space-y-0.5">
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                  {person.displayName}
                </h3>
                {person.username && (
                  <p className="font-mono text-[11px] text-blue-600 dark:text-blue-400 truncate">
                    {formatUsernameDisplay(person.username)}
                  </p>
                )}
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {getCountryFlag(person.country)} {person.country || t.discover.noCountry}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {getLanguageDisplayLabel(person.nativeLanguage)}
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono font-medium text-blue-600 dark:text-blue-400">
                    {person.englishLevel}
                  </span>
                  {online && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span className="text-emerald-600 dark:text-emerald-400">
                        {t.discover.online}
                      </span>
                    </>
                  )}
                </p>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 line-clamp-2">
              {person.bio || t.discover.noBio}
            </p>

            <div className="space-y-1">
              <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                {person.interests.length > 0
                  ? person.interests.join(' · ')
                  : t.discover.noInterestsYet}
              </p>
              {shared > 0 && (
                <p className="text-[11px] font-medium text-blue-600 dark:text-blue-400 tabular-nums">
                  {shared} {t.discover.sharedLabel}
                </p>
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-navy-800 flex items-center gap-2">
            {chatLocked ? (
              <button
                type="button"
                onClick={() => setSelectedProfile(person)}
                title={t.discover.friendsOnlyHint}
                className="flex-1 h-9 px-3 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-500 dark:text-slate-400 text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{t.discover.friendsBadge}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isOpeningChat}
                onClick={() => void handleStartChat(person)}
                className="flex-1 h-9 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 active:scale-[0.98] disabled:opacity-60 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{t.discover.startChat}</span>
              </button>
            )}

            {isFriend ? (
              <button
                type="button"
                onClick={() => setSelectedProfile(person)}
                title={t.discover.friendsBadge}
                className="h-9 px-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5" />
              </button>
            ) : incomingReq?.status === 'pending' ? (
              <button
                type="button"
                onClick={() => void handleAccept(incomingReq.requestId)}
                className="h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{t.discover.accept}</span>
              </button>
            ) : isPendingSent ? (
              <button
                type="button"
                onClick={() => setSelectedProfile(person)}
                className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-navy-700 text-slate-500 dark:text-slate-400 text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                {t.discover.requestSent}
              </button>
            ) : (
              <button
                type="button"
                disabled={isSendingReq}
                onClick={() => void handleSendRequest(person.userId)}
                title={t.discover.addFriend}
                className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 disabled:opacity-50 text-slate-700 dark:text-slate-200 inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setSelectedProfile(person)}
              className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer whitespace-nowrap"
            >
              {t.discover.viewProfile}
            </button>
          </div>
        </article>
      </Reveal>
    );
  };

  const selectedRel = selectedProfile
    ? getRelationship(selectedProfile.userId)
    : { incomingReq: undefined, outgoingReq: undefined, isFriend: false, isPendingSent: false };

  return (
    <div className="space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-navy-700/70">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.discover.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t.discover.subtitle}
          </p>
        </div>

        {/* Clean Tab Bar */}
        <div className="inline-flex gap-1 p-1 rounded-xl bg-slate-100 dark:bg-navy-900 border border-slate-200 dark:border-navy-700/80 shrink-0 w-fit">
          <button
            type="button"
            onClick={() => setTab('explore')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
              tab === 'explore'
                ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {t.discover.tabExplore}
          </button>
          <button
            type="button"
            onClick={() => setTab('friends')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
              tab === 'friends'
                ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span>{t.discover.tabFriends}</span>
            {friendsList.length > 0 && (
              <span className="font-mono text-[10px] opacity-80">{friendsList.length}</span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('requests')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 ${
              tab === 'requests'
                ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span>{t.discover.tabRequests}</span>
            {pendingIncoming.length > 0 && (
              <span className="min-w-[16px] h-4 px-1 rounded-full bg-blue-600 dark:bg-blue-400 text-white dark:text-navy-950 text-[10px] font-semibold flex items-center justify-center tabular-nums">
                {pendingIncoming.length}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* FRIENDS TAB */}
      {tab === 'friends' && (
        <section className="space-y-4 animate-msg-enter">
          {friendsList.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-600/10 dark:bg-blue-500/15 flex items-center justify-center mx-auto">
                <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                {t.discover.friendsEmptyTitle}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                {t.discover.friendsEmptyDesc}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {friendsList.map(({ req, person }) => (
                <article
                  key={req.requestId}
                  className="surface-interactive rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-5 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <UserAvatar
                      name={person.displayName}
                      userId={person.userId}
                      photoURL={person.photoURL}
                      hasCustomAvatar={person.hasCustomAvatar}
                      avatarUpdatedAt={person.avatarUpdatedAt}
                      isOnline={isUserOnline(person.lastSeenAt, person.showOnlineStatus)}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {person.displayName}
                      </h3>
                      {person.username && (
                        <p className="font-mono text-[11px] text-blue-600 dark:text-blue-400 truncate">
                          {formatUsernameDisplay(person.username)}
                        </p>
                      )}
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {getCountryFlag(person.country)} {person.country || t.discover.noCountry} ·{' '}
                        <span className="font-mono text-blue-600 dark:text-blue-400">
                          {person.englishLevel}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-100 dark:border-navy-800 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleStartChat(person)}
                      className="flex-1 h-9 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{t.discover.startChat}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedProfile(person)}
                      className="h-9 px-2.5 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      {t.discover.viewProfile}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRemoveOrCancel(req.requestId, 'remove')}
                      aria-label={t.discover.removeFriend}
                      title={t.discover.removeFriend}
                      className="h-9 w-9 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-red-50 dark:hover:bg-red-950/30 text-slate-500 hover:text-red-600 dark:hover:text-red-400 flex items-center justify-center cursor-pointer"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* REQUESTS TAB */}
      {tab === 'requests' && (
        <div className="space-y-8 animate-msg-enter">
          <section className="space-y-3">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              {t.discover.incomingTitle}
            </h2>
            {pendingIncoming.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 rounded-xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-5">
                {t.discover.noIncoming}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {pendingIncoming.map(({ req, person }) => (
                  <div
                    key={req.requestId}
                    className="rounded-xl border border-blue-200 dark:border-blue-500/30 bg-blue-50/50 dark:bg-blue-500/8 p-4 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedProfile(person)}
                      className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                    >
                      <UserAvatar
                        name={person.displayName}
                        userId={person.userId}
                        photoURL={person.photoURL}
                        hasCustomAvatar={person.hasCustomAvatar}
                        avatarUpdatedAt={person.avatarUpdatedAt}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {person.displayName}
                        </p>
                        {person.username && (
                          <p className="font-mono text-[11px] text-blue-600 dark:text-blue-400 truncate">
                            {formatUsernameDisplay(person.username)}
                          </p>
                        )}
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {getCountryFlag(person.country)} {person.country || t.discover.noCountry}
                        </p>
                      </div>
                    </button>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleAccept(req.requestId)}
                        className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium cursor-pointer"
                      >
                        {t.discover.accept}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDecline(req.requestId)}
                        aria-label={t.discover.decline}
                        className="w-8 h-8 rounded-lg border border-slate-200 dark:border-navy-700 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              {t.discover.outgoingTitle}
            </h2>
            {pendingOutgoing.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 rounded-xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-5">
                {t.discover.noOutgoing}
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {pendingOutgoing.map(({ req, person }) => (
                  <div
                    key={req.requestId}
                    className="rounded-xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-4 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedProfile(person)}
                      className="flex items-center gap-3 min-w-0 text-left cursor-pointer"
                    >
                      <UserAvatar
                        name={person.displayName}
                        userId={person.userId}
                        photoURL={person.photoURL}
                        hasCustomAvatar={person.hasCustomAvatar}
                        avatarUpdatedAt={person.avatarUpdatedAt}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {person.displayName}
                        </p>
                        {person.username && (
                          <p className="font-mono text-[11px] text-blue-600 dark:text-blue-400 truncate">
                            {formatUsernameDisplay(person.username)}
                          </p>
                        )}
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {getCountryFlag(person.country)} {person.country || t.discover.noCountry}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRemoveOrCancel(req.requestId, 'cancel')}
                      className="h-8 px-3 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer shrink-0"
                    >
                      {t.discover.cancelRequest}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* EXPLORE TAB */}
      {tab === 'explore' && (
        <div className="space-y-8">
          {/* Quick Inline Incoming Requests Alert */}
          {pendingIncoming.length > 0 && (
            <section className="space-y-3 animate-msg-enter">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                  {t.discover.incomingTitle}
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('requests')}
                  className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  {t.discover.tabRequests} ({pendingIncoming.length})
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {pendingIncoming.slice(0, 2).map(({ req, person }) => (
                  <div
                    key={req.requestId}
                    className="rounded-xl border border-blue-200 dark:border-blue-500/30 bg-blue-50/50 dark:bg-blue-500/8 p-4 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <UserAvatar
                        name={person.displayName}
                        userId={person.userId}
                        photoURL={person.photoURL}
                        hasCustomAvatar={person.hasCustomAvatar}
                        avatarUpdatedAt={person.avatarUpdatedAt}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                          {person.displayName}
                        </p>
                        {person.username && (
                          <p className="font-mono text-[11px] text-blue-600 dark:text-blue-400 truncate">
                            {formatUsernameDisplay(person.username)}
                          </p>
                        )}
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {getCountryFlag(person.country)} {person.country || t.discover.noCountry}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleAccept(req.requestId)}
                        className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium cursor-pointer"
                      >
                        {t.discover.accept}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDecline(req.requestId)}
                        aria-label={t.discover.decline}
                        className="w-8 h-8 rounded-lg border border-slate-200 dark:border-navy-700 flex items-center justify-center text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Search & Filter Bar */}
          <section className="rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-4 sm:p-5 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={nameQuery}
                onChange={(e) => setNameQuery(e.target.value)}
                placeholder={t.discover.searchPlaceholder}
                className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              <div className="space-y-1">
                <label htmlFor="disc-country" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {t.discover.filterCountry}
                </label>
                <select
                  id="disc-country"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">{t.discover.allCountries}</option>
                  {COUNTRIES.map((item) => (
                    <option key={item} value={item}>
                      {getCountryFlag(item)} {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="disc-native" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {t.discover.filterNative}
                </label>
                <select
                  id="disc-native"
                  value={nativeLanguage}
                  onChange={(e) => setNativeLanguage(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 [color-scheme:light] dark:[color-scheme:dark]"
                >
                  <option value="" className="bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100">
                    {t.discover.allLanguages}
                  </option>
                  {SUPPORTED_LANGUAGES.map((item) => (
                    <option
                      key={item.bcp47}
                      value={item.bcp47}
                      className="bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100"
                    >
                      {item.nativeLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="disc-level" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {t.discover.filterLevel}
                </label>
                <select
                  id="disc-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">{t.discover.allLevels}</option>
                  {CEFR_LEVELS.map((item) => (
                    <option key={item} value={item}>
                      {item} — {t.levels[item]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label htmlFor="disc-interest" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {t.discover.filterInterest}
                </label>
                <select
                  id="disc-interest"
                  value={interest}
                  onChange={(e) => setInterest(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">{t.discover.allInterests}</option>
                  {SUGGESTED_INTERESTS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1 col-span-2 sm:col-span-1">
                <label htmlFor="disc-avail" className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {t.discover.filterAvailability}
                </label>
                <select
                  id="disc-avail"
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value as '' | AvailabilityStatus)}
                  className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">{t.discover.allAvailability}</option>
                  <option value="open">{t.profile.availabilityOptions.open}</option>
                  <option value="busy">{t.profile.availabilityOptions.busy}</option>
                  <option value="away">{t.profile.availabilityOptions.away}</option>
                </select>
              </div>
            </div>

            {hasFilters && (
              <div className="flex justify-end animate-msg-enter">
                <button
                  type="button"
                  onClick={() => {
                    setNameQuery('');
                    setCountry('');
                    setNativeLanguage('');
                    setLevel('');
                    setInterest('');
                    setAvailability('');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{t.discover.clearFilters}</span>
                </button>
              </div>
            )}
          </section>

          {/* Loading Skeletons */}
          {loading && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-5 space-y-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full bg-slate-100 dark:bg-navy-800 animate-skeleton" />
                    <div className="space-y-2 flex-1">
                      <div className="h-3 w-28 rounded bg-slate-100 dark:bg-navy-800 animate-skeleton" />
                      <div className="h-2.5 w-20 rounded bg-slate-100 dark:bg-navy-800/80 animate-skeleton" />
                    </div>
                  </div>
                  <div className="h-3 w-full rounded bg-slate-100 dark:bg-navy-800/70 animate-skeleton" />
                  <div className="h-9 w-full rounded-lg bg-slate-100 dark:bg-navy-800 animate-skeleton" />
                </div>
              ))}
            </div>
          )}

          {/* Honest Empty State — Zero Fake Users */}
          {!loading && visiblePeople.length === 0 && (
            <Reveal>
              <section className="rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-10 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-600/10 dark:bg-blue-500/15 flex items-center justify-center mx-auto">
                  <Compass className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                  {t.discover.emptyDirectoryTitle}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-md mx-auto">
                  {t.discover.emptyDirectoryDesc}
                </p>
              </section>
            </Reveal>
          )}

          {/* Recommended Section */}
          {!loading && recommended.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {t.discover.recommendedTitle}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {recommended.map(({ person }, idx) => renderPersonCard(person, idx * 50))}
              </div>
            </section>
          )}

          {/* All / Filtered People */}
          {!loading && visiblePeople.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {t.discover.allPeopleTitle}
              </h2>
              {filteredPeople.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-8 text-center space-y-2">
                  <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                    {t.discover.emptyFilteredTitle}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.discover.emptyFilteredDesc}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {filteredPeople.map((person, idx) => renderPersonCard(person, idx * 45))}
                </div>
              )}
            </section>
          )}
        </div>
      )}

      <UserProfileModal
        profile={selectedProfile}
        currentUid={uid}
        incomingReq={selectedRel.incomingReq}
        outgoingReq={
          selectedRel.outgoingReq ??
          (selectedProfile && selectedRel.isPendingSent
            ? {
                requestId: makeSortedPairId(uid, selectedProfile.userId),
                fromUid: uid,
                toUid: selectedProfile.userId,
                status: 'pending',
                createdAt: null,
                updatedAt: null,
              }
            : undefined)
        }
        isFriend={selectedRel.isFriend}
        isBlocked={selectedProfile ? blockedSet.has(selectedProfile.userId) : false}
        onClose={() => setSelectedProfile(null)}
        onStartChat={(p) => void handleStartChat(p)}
        onSendRequest={(toUid) => void handleSendRequest(toUid)}
        onAcceptRequest={(id) => void handleAccept(id)}
        onDeclineRequest={(id) => void handleDecline(id)}
        onRemoveOrCancel={(id) => void handleRemoveOrCancel(id, selectedRel.isFriend ? 'remove' : 'cancel')}
        onToggleBlock={(target, blocked) => void handleToggleBlock(target, blocked)}
      />

      <Toast
        message={toast?.text ?? null}
        type={toast?.type ?? 'success'}
        onDismiss={() => setToast(null)}
      />
    </div>
  );
}
