import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Copy,
  Globe2,
  Languages,
  Lock,
  MessageSquare,
  ShieldBan,
  ShieldCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useI18n } from '../contexts/I18nContext.tsx';
import { fetchProfileByUsername } from '../firebase/profileService.ts';
import { getLanguageDisplayLabel } from '../utils/languages.ts';
import {
  blockUser,
  classifySocialError,
  deleteFriendRequest,
  getAcceptedFriendsCount,
  getOrCreateConversation,
  respondToFriendRequest,
  sendFriendRequest,
  subscribeToBlocks,
  subscribeToFriendRequests,
  unblockUser,
} from '../firebase/socialService.ts';
import { Conversation, FriendRequest, PublicProfile, UserBlock } from '../types/user.ts';
import { formatJoinDate, getCountryFlag, isUserOnline } from '../utils/countries.ts';
import { formatUsernameDisplay, getProfileShareUrl } from '../utils/username.ts';
import { Toast } from '../components/common/Toast.tsx';
import { UserAvatar } from '../components/common/UserAvatar.tsx';
import { FriendsListModal } from '../components/profile/FriendsListModal.tsx';
import { UserProfileModal } from '../components/social/UserProfileModal.tsx';

interface PublicProfilePageProps {
  usernameLower: string;
  onBack: () => void;
  onOpenConversation: (
    conversationId: string,
    partner: PublicProfile,
    conversation?: Conversation,
  ) => void;
  onOpenOwnProfile: () => void;
  onOpenPublicProfile?: (usernameLower: string) => void;
}

export function PublicProfilePage({
  usernameLower,
  onBack,
  onOpenConversation,
  onOpenOwnProfile,
  onOpenPublicProfile,
}: PublicProfilePageProps) {
  const { user } = useAuth();
  const { t, language } = useI18n();
  const uid = user?.uid ?? '';

  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [incomingReqs, setIncomingReqs] = useState<FriendRequest[]>([]);
  const [outgoingReqs, setOutgoingReqs] = useState<FriendRequest[]>([]);
  const [blocks, setBlocks] = useState<UserBlock[]>([]);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [friendsCount, setFriendsCount] = useState<number | null>(null);
  const [friendsModalOpen, setFriendsModalOpen] = useState(false);
  const [friendsModalTarget, setFriendsModalTarget] = useState<{
    uid: string;
    name?: string;
    count: number | null;
  } | null>(null);
  const [selectedFriend, setSelectedFriend] = useState<PublicProfile | null>(null);
  const [selectedFriendCount, setSelectedFriendCount] = useState<number | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const refreshProfileFriendsCount = useCallback(async (targetUid: string) => {
    try {
      const count = await getAcceptedFriendsCount(targetUid);
      setFriendsCount(count);
    } catch {
      setFriendsCount(null);
    }
  }, []);

  useEffect(() => {
    if (!profile?.userId) {
      setFriendsCount(null);
      return;
    }
    void refreshProfileFriendsCount(profile.userId);
  }, [profile?.userId, refreshProfileFriendsCount]);

  useEffect(() => {
    if (!selectedFriend) {
      setSelectedFriendCount(null);
      return;
    }
    let active = true;
    void getAcceptedFriendsCount(selectedFriend.userId)
      .then((count) => {
        if (active) setSelectedFriendCount(count);
      })
      .catch(() => {
        if (active) setSelectedFriendCount(null);
      });
    return () => {
      active = false;
    };
  }, [selectedFriend]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setProfile(null);

    void fetchProfileByUsername(usernameLower)
      .then((res) => {
        if (!active) return;
        if (res) {
          setProfile(res);
        } else {
          setNotFound(true);
        }
      })
      .catch(() => {
        if (!active) return;
        setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [usernameLower]);

  useEffect(() => {
    if (!uid) return;
    const unsubReqs = subscribeToFriendRequests(uid, (inc, out) => {
      setIncomingReqs(inc);
      setOutgoingReqs(out);
    });
    const unsubBlocks = subscribeToBlocks(uid, setBlocks);
    return () => {
      unsubReqs();
      unsubBlocks();
    };
  }, [uid]);

  const blockedSet = useMemo(() => new Set(blocks.map((b) => b.blockedId)), [blocks]);

  const relationship = useMemo(() => {
    if (!profile) {
      return { incomingReq: undefined, outgoingReq: undefined, isFriend: false, isBlocked: false };
    }
    const incomingReq = incomingReqs.find((r) => r.fromUid === profile.userId);
    const outgoingReq = outgoingReqs.find((r) => r.toUid === profile.userId);
    const isFriend = incomingReq?.status === 'accepted' || outgoingReq?.status === 'accepted';
    const isBlocked = blockedSet.has(profile.userId);
    return { incomingReq, outgoingReq, isFriend, isBlocked };
  }, [blockedSet, incomingReqs, outgoingReqs, profile]);

  const isOwnProfile = Boolean(profile && profile.userId === uid);
  const friendsOnlyBlocked = Boolean(
    profile && !isOwnProfile && profile.messagePrivacy === 'friends' && !relationship.isFriend,
  );
  const memberSince = profile ? formatJoinDate(profile.createdAt, language) : '';
  const online = profile ? isUserOnline(profile.lastSeenAt, profile.showOnlineStatus) : false;

  const handleCopyLink = async () => {
    if (!profile?.username) return;
    const url = getProfileShareUrl(profile.username);
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setToast({ type: 'success', text: t.profile.linkCopiedToast });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setToast({ type: 'error', text: t.auth.errorGeneric });
    }
  };

  const getSocialErrorText = (err: unknown): string => {
    const code = classifySocialError(err);
    if (code === 'self_action') return t.discover.cannotAddSelfError;
    if (code === 'already_pending') return t.discover.alreadyPendingError;
    if (code === 'already_friends') return t.discover.alreadyFriendsError;
    if (code === 'permission_denied') return t.discover.actionPermissionError;
    return t.auth.errorGeneric;
  };

  const handleStartChat = async () => {
    if (!uid || !profile || isOwnProfile || relationship.isBlocked) return;
    if (friendsOnlyBlocked) {
      setToast({ type: 'error', text: t.discover.friendsOnlyHint });
      return;
    }
    setBusy(true);
    try {
      const conv = await getOrCreateConversation(uid, profile.userId);
      onOpenConversation(conv.conversationId, profile, conv);
    } catch (err) {
      setToast({ type: 'error', text: getSocialErrorText(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleSendRequest = async () => {
    if (!uid || !profile) return;
    setBusy(true);
    try {
      await sendFriendRequest(uid, profile.userId);
      setToast({ type: 'success', text: t.discover.requestSentToast });
    } catch (err) {
      setToast({ type: 'error', text: getSocialErrorText(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleAccept = async (reqId: string) => {
    setBusy(true);
    try {
      await respondToFriendRequest(reqId, 'accepted');
      setToast({ type: 'success', text: t.discover.requestAcceptedToast });
      if (profile?.userId) void refreshProfileFriendsCount(profile.userId);
    } catch (err) {
      setToast({ type: 'error', text: getSocialErrorText(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleDecline = async (reqId: string) => {
    setBusy(true);
    try {
      await respondToFriendRequest(reqId, 'declined');
    } catch {
      setToast({ type: 'error', text: t.auth.errorGeneric });
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveOrCancel = async (reqId: string, mode: 'remove' | 'cancel') => {
    setBusy(true);
    try {
      await deleteFriendRequest(reqId);
      setToast({
        type: 'success',
        text: mode === 'remove' ? t.discover.friendRemovedToast : t.discover.requestCancelledToast,
      });
      if (mode === 'remove' && profile?.userId) {
        void refreshProfileFriendsCount(profile.userId);
      }
    } catch {
      setToast({ type: 'error', text: t.auth.errorGeneric });
    } finally {
      setBusy(false);
    }
  };

  const handleToggleBlock = async () => {
    if (!uid || !profile) return;
    setBusy(true);
    try {
      if (relationship.isBlocked) {
        await unblockUser(uid, profile.userId);
      } else {
        await blockUser(uid, profile.userId);
        setToast({ type: 'success', text: t.discover.blockedToast });
      }
    } catch {
      setToast({ type: 'error', text: t.auth.errorGeneric });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-msg-enter">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="h-9 px-3 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t.profile.backToApp}</span>
        </button>

        <span className="font-mono text-xs text-slate-400 dark:text-slate-500">
          {formatUsernameDisplay(usernameLower)}
        </span>
      </div>

      {loading && (
        <div className="rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-8 space-y-5">
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-slate-100 dark:bg-navy-800 animate-skeleton shrink-0" />
            <div className="space-y-2.5 flex-1">
              <div className="h-5 w-44 rounded bg-slate-100 dark:bg-navy-800 animate-skeleton" />
              <div className="h-3.5 w-28 rounded bg-slate-100 dark:bg-navy-800/80 animate-skeleton" />
              <div className="h-3 w-36 rounded bg-slate-100 dark:bg-navy-800/70 animate-skeleton" />
            </div>
          </div>
          <div className="h-16 w-full rounded-xl bg-slate-100 dark:bg-navy-800/60 animate-skeleton" />
        </div>
      )}

      {!loading && notFound && (
        <section className="rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-navy-800 flex items-center justify-center mx-auto text-slate-500 dark:text-slate-400 font-mono text-lg font-semibold">
            @
          </div>
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            {t.profile.publicProfileNotFound}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            {t.profile.publicProfileNotFoundDesc}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onBack}
              className="h-10 px-5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium cursor-pointer"
            >
              {t.profile.backToApp}
            </button>
          </div>
        </section>
      )}

      {!loading && profile && (
        <article className="rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-6 sm:p-8 space-y-6">
          <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
            <div className="flex items-center gap-4 min-w-0">
              <UserAvatar
                name={profile.displayName}
                userId={profile.userId}
                photoURL={profile.photoURL}
                hasCustomAvatar={profile.hasCustomAvatar}
                avatarUpdatedAt={profile.avatarUpdatedAt}
                isOnline={online}
                size="lg"
              />
              <div className="min-w-0 space-y-1">
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white truncate">
                  {profile.displayName}
                </h1>
                {profile.username && (
                  <p className="font-mono text-sm font-medium text-blue-600 dark:text-blue-400 truncate">
                    {formatUsernameDisplay(profile.username)}
                  </p>
                )}
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                  <span>
                    {getCountryFlag(profile.country)} {profile.country || t.discover.noCountry}
                  </span>
                {online && (
                  <>
                    <span className="text-slate-300 dark:text-navy-600">·</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                      {t.conversation.online}
                    </span>
                  </>
                )}
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setFriendsModalTarget({
                      uid: profile.userId,
                      name: profile.displayName,
                      count: friendsCount,
                    });
                    setFriendsModalOpen(true);
                  }}
                  className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-950/70 hover:border-blue-400 dark:hover:border-blue-500/60 hover:bg-blue-600/5 dark:hover:bg-blue-500/10 transition-all active:scale-95 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                    {friendsCount !== null ? friendsCount : '—'}
                  </span>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                    {friendsCount === 1 ? t.profile.friendsSingular : t.profile.friendsPlural}
                  </span>
                </button>
              </div>
            </div>
          </div>

            {profile.username && (
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="h-9 px-3.5 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                {copied ? (
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{t.profile.copyLink}</span>
              </button>
            )}
          </header>

          {/* Meta grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-100 dark:border-navy-800 px-3.5 py-2.5 flex items-center gap-2.5">
              <Languages className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-slate-400 text-[10px] uppercase tracking-wider">
                  {t.profile.nativeLanguage}
                </p>
                <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                  {getLanguageDisplayLabel(profile.nativeLanguage)}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-100 dark:border-navy-800 px-3.5 py-2.5 flex items-center gap-2.5">
              <Globe2 className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-slate-400 text-[10px] uppercase tracking-wider">
                  {t.discover.levelLabel}
                </p>
                <p className="font-mono font-semibold text-blue-600 dark:text-blue-400">
                  {profile.englishLevel}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-navy-950 border border-slate-100 dark:border-navy-800 px-3.5 py-2.5 flex items-center gap-2.5">
              <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-slate-400 text-[10px] uppercase tracking-wider">
                  {t.profile.memberSince}
                </p>
                <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                  {memberSince || '—'}
                </p>
              </div>
            </div>
          </div>

          {profile.bio && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.profile.bio}
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                {profile.bio}
              </p>
            </div>
          )}

          {profile.learningGoals && (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.profile.learningGoals}
              </p>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                {profile.learningGoals}
              </p>
            </div>
          )}

          {profile.interests.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {t.profile.interests}
              </p>
              <div className="flex flex-wrap gap-2">
                {profile.interests.map((interest) => (
                  <span
                    key={interest}
                    className="px-3 py-1 rounded-full bg-slate-100 dark:bg-navy-800 text-xs text-slate-700 dark:text-slate-300"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            </div>
          )}

          {profile.patientConversations && (
            <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">
              {t.discover.patientBadge}
            </p>
          )}

          {/* Actions */}
          <div className="pt-5 border-t border-slate-100 dark:border-navy-800 flex flex-wrap items-center gap-2.5">
            {isOwnProfile ? (
              <button
                type="button"
                onClick={onOpenOwnProfile}
                className="h-10 px-5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium cursor-pointer"
              >
                {t.profile.editButton}
              </button>
            ) : (
              <>
                {!relationship.isBlocked && (
                  <button
                    type="button"
                    disabled={busy || friendsOnlyBlocked}
                    title={friendsOnlyBlocked ? t.discover.friendsOnlyHint : undefined}
                    onClick={() => void handleStartChat()}
                    className="h-10 px-5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:bg-slate-200 dark:disabled:bg-navy-800 disabled:text-slate-500 text-white text-sm font-medium inline-flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {friendsOnlyBlocked ? (
                      <Lock className="w-4 h-4" />
                    ) : (
                      <MessageSquare className="w-4 h-4" />
                    )}
                    <span>{t.discover.startChat}</span>
                  </button>
                )}

                {!relationship.isBlocked && relationship.isFriend && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      const reqId = relationship.incomingReq?.requestId || relationship.outgoingReq?.requestId;
                      if (reqId) void handleRemoveOrCancel(reqId, 'remove');
                    }}
                    className="h-10 px-4 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-red-50 dark:hover:bg-red-950/30 text-sm font-medium text-slate-700 dark:text-slate-200 hover:text-red-600 dark:hover:text-red-400 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserMinus className="w-4 h-4" />
                    <span>{t.discover.removeFriend}</span>
                  </button>
                )}

                {!relationship.isBlocked &&
                  !relationship.isFriend &&
                  relationship.incomingReq?.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleAccept(relationship.incomingReq!.requestId)}
                        className="h-10 px-4 rounded-lg border border-blue-200 dark:border-blue-500/40 bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-300 text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                        <span>{t.discover.accept}</span>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDecline(relationship.incomingReq!.requestId)}
                        className="h-10 px-3 rounded-lg border border-slate-200 dark:border-navy-700 text-sm text-slate-600 dark:text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                        <span>{t.discover.decline}</span>
                      </button>
                    </>
                  )}

                {!relationship.isBlocked &&
                  !relationship.isFriend &&
                  !relationship.incomingReq &&
                  relationship.outgoingReq?.status === 'pending' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void handleRemoveOrCancel(relationship.outgoingReq!.requestId, 'cancel')
                      }
                      className="h-10 px-4 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-sm font-medium text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Clock className="w-4 h-4" />
                      <span>{t.discover.cancelRequest}</span>
                    </button>
                  )}

                {!relationship.isBlocked &&
                  !relationship.isFriend &&
                  !relationship.incomingReq &&
                  !relationship.outgoingReq && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleSendRequest()}
                      className="h-10 px-4 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-sm font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>{t.discover.addFriend}</span>
                    </button>
                  )}

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleToggleBlock()}
                  className="ml-auto h-10 px-3.5 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-medium text-slate-500 hover:text-red-600 dark:hover:text-red-400 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {relationship.isBlocked ? (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{t.conversation.unblockUser}</span>
                    </>
                  ) : (
                    <>
                      <ShieldBan className="w-3.5 h-3.5" />
                      <span>{t.discover.blockUser}</span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </article>
      )}

      <FriendsListModal
        open={friendsModalOpen}
        targetUid={friendsModalTarget?.uid ?? null}
        targetName={friendsModalTarget?.name}
        isOwnProfile={friendsModalTarget?.uid === uid}
        totalCount={
          friendsModalTarget?.uid === profile?.userId
            ? friendsCount
            : friendsModalTarget?.count ?? null
        }
        onClose={() => setFriendsModalOpen(false)}
        onSelectFriend={(friend) => {
          setFriendsModalOpen(false);
          if (friend.userId === uid) {
            onOpenOwnProfile();
            return;
          }
          if (friend.usernameLower && onOpenPublicProfile) {
            onOpenPublicProfile(friend.usernameLower);
          } else {
            setSelectedFriend(friend);
          }
        }}
      />

      <UserProfileModal
        profile={selectedFriend}
        currentUid={uid}
        incomingReq={
          selectedFriend
            ? incomingReqs.find((r) => r.fromUid === selectedFriend.userId)
            : undefined
        }
        outgoingReq={
          selectedFriend
            ? outgoingReqs.find((r) => r.toUid === selectedFriend.userId)
            : undefined
        }
        isFriend={Boolean(
          selectedFriend &&
            (incomingReqs.find((r) => r.fromUid === selectedFriend.userId)?.status === 'accepted' ||
              outgoingReqs.find((r) => r.toUid === selectedFriend.userId)?.status === 'accepted'),
        )}
        isBlocked={Boolean(selectedFriend && blockedSet.has(selectedFriend.userId))}
        friendsCount={selectedFriendCount}
        onOpenFriendsList={(target) => {
          setSelectedFriend(null);
          setFriendsModalTarget({
            uid: target.userId,
            name: target.displayName,
            count: selectedFriendCount,
          });
          setFriendsModalOpen(true);
        }}
        onClose={() => setSelectedFriend(null)}
        onStartChat={(partner) => {
          if (!uid || partner.userId === uid) return;
          void getOrCreateConversation(uid, partner.userId)
            .then((conv) => onOpenConversation(conv.conversationId, partner, conv))
            .catch((err) => setToast({ type: 'error', text: getSocialErrorText(err) }));
        }}
        onSendRequest={(toUid) => {
          if (!uid || toUid === uid) return;
          void sendFriendRequest(uid, toUid)
            .then(() => setToast({ type: 'success', text: t.discover.requestSentToast }))
            .catch((err) => setToast({ type: 'error', text: getSocialErrorText(err) }));
        }}
        onAcceptRequest={(reqId) => {
          void respondToFriendRequest(reqId, 'accepted')
            .then(() => {
              setToast({ type: 'success', text: t.discover.requestAcceptedToast });
              if (profile?.userId) void refreshProfileFriendsCount(profile.userId);
            })
            .catch((err) => setToast({ type: 'error', text: getSocialErrorText(err) }));
        }}
        onDeclineRequest={(reqId) => void respondToFriendRequest(reqId, 'declined')}
        onRemoveOrCancel={(reqId) => {
          void deleteFriendRequest(reqId)
            .then(() => {
              if (profile?.userId) void refreshProfileFriendsCount(profile.userId);
            })
            .catch(() => setToast({ type: 'error', text: t.auth.errorGeneric }));
        }}
        onToggleBlock={(targetUid, blocked) => {
          if (!uid) return;
          if (blocked) {
            void unblockUser(uid, targetUid);
          } else {
            void blockUser(uid, targetUid).then(() => {
              setToast({ type: 'success', text: t.discover.blockedToast });
              setSelectedFriend(null);
            });
          }
        }}
      />

      <Toast
        message={toast?.text ?? null}
        type={toast?.type ?? 'success'}
        onDismiss={() => setToast(null)}
      />
    </div>
  );
}
