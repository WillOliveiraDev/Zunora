import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Check, Edit3, Link2, Plus, Trash2, Users, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useI18n } from '../contexts/I18nContext.tsx';
import {
  claimOrChangeUsername,
  removeCustomAvatar,
  uploadCustomAvatar,
} from '../firebase/profileService.ts';
import {
  AvailabilityStatus,
  CEFR_LEVELS,
  CefrLevel,
  Conversation,
  COUNTRIES,
  FIELD_LIMITS,
  FriendRequest,
  PublicProfile,
  SUGGESTED_INTERESTS,
  UserBlock,
} from '../types/user.ts';
import { getCountryFlag, formatJoinDate } from '../utils/countries.ts';
import {
  getLanguageDisplayLabel,
  normalizeLanguageCode,
  SUPPORTED_LANGUAGES,
} from '../utils/languages.ts';
import {
  formatUsernameDisplay,
  getProfileShareUrl,
  normalizeUsername,
  validateUsername,
} from '../utils/username.ts';
import {
  blockUser,
  classifySocialError,
  deleteFriendRequest,
  getAcceptedFriendsCount,
  getOrCreateConversation,
  respondToFriendRequest,
  sendFriendRequest,
  subscribeToBlocks,
  subscribeToConversations,
  subscribeToFriendRequests,
  unblockUser,
} from '../firebase/socialService.ts';
import { readFileAsDataUrl, validateImageFile } from '../utils/imageProcessing.ts';
import { Reveal } from '../components/common/Reveal.tsx';
import { Toast } from '../components/common/Toast.tsx';
import { UserAvatar } from '../components/common/UserAvatar.tsx';
import { AvatarCropModal } from '../components/profile/AvatarCropModal.tsx';
import { FriendsListModal } from '../components/profile/FriendsListModal.tsx';
import { UsernameField, UsernameStatus } from '../components/profile/UsernameField.tsx';
import { UserProfileModal } from '../components/social/UserProfileModal.tsx';

interface ProfilePageProps {
  onOpenConversation?: (
    conversationId: string,
    partner: PublicProfile,
    conversation?: Conversation,
  ) => void;
  onOpenPublicProfile?: (usernameLower: string) => void;
}

export function ProfilePage({ onOpenConversation, onOpenPublicProfile }: ProfilePageProps) {
  const { user, profile, account, saveProfile, applyAvatarUpdate, applyUsernameUpdate } = useAuth();
  const { t, language } = useI18n();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [editing, setEditing] = useState(false);

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [username, setUsername] = useState(profile?.username || '');
  const [usernameStatus, setUsernameStatus] = useState<UsernameStatus>('idle');
  const [country, setCountry] = useState(profile?.country || '');
  const [nativeLanguage, setNativeLanguage] = useState(() =>
    normalizeLanguageCode(profile?.nativeLanguage, language),
  );
  const [englishLevel, setEnglishLevel] = useState<CefrLevel>(profile?.englishLevel || 'A1');
  const [availability, setAvailability] = useState<AvailabilityStatus>(
    profile?.availability || 'open',
  );
  const [interests, setInterests] = useState<string[]>(profile?.interests || []);
  const [customInterest, setCustomInterest] = useState('');
  const [bio, setBio] = useState(profile?.bio || '');
  const [learningGoals, setLearningGoals] = useState(profile?.learningGoals || '');
  const [patientConversations, setPatientConversations] = useState(
    profile?.patientConversations ?? true,
  );

  const [saving, setSaving] = useState(false);
  const [cropSource, setCropSource] = useState<string | null>(null);
  const [removingAvatar, setRemovingAvatar] = useState(false);
  const [liveFriendsCount, setLiveFriendsCount] = useState<number>(0);
  const [friendsCountLoaded, setFriendsCountLoaded] = useState(false);
  const [friendsModalOpen, setFriendsModalOpen] = useState(false);
  const [friendsModalTarget, setFriendsModalTarget] = useState<{
    uid: string;
    name?: string;
    count: number | null;
  } | null>(null);
  const [selectedFriend, setSelectedFriend] = useState<PublicProfile | null>(null);
  const [selectedFriendCount, setSelectedFriendCount] = useState<number | null>(null);
  const [incomingReqs, setIncomingReqs] = useState<FriendRequest[]>([]);
  const [outgoingReqs, setOutgoingReqs] = useState<FriendRequest[]>([]);
  const [blocks, setBlocks] = useState<UserBlock[]>([]);
  const [liveConversationsCount, setLiveConversationsCount] = useState(0);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const refreshOwnFriendsCount = useCallback(async (uid: string) => {
    try {
      const exact = await getAcceptedFriendsCount(uid);
      setLiveFriendsCount(exact);
      setFriendsCountLoaded(true);
    } catch {
      // Keep snapshot-derived count as fallback
    }
  }, []);

  useEffect(() => {
    if (!user?.uid) return;
    const uid = user.uid;
    void refreshOwnFriendsCount(uid);
    const unsubReqs = subscribeToFriendRequests(uid, (inc, out) => {
      setIncomingReqs(inc);
      setOutgoingReqs(out);
      const friendIds = new Set<string>();
      inc.forEach((r) => {
        if (r.status === 'accepted') friendIds.add(r.fromUid);
      });
      out.forEach((r) => {
        if (r.status === 'accepted') friendIds.add(r.toUid);
      });
      setLiveFriendsCount(friendIds.size);
      setFriendsCountLoaded(true);
      void refreshOwnFriendsCount(uid);
    });
    const unsubBlocks = subscribeToBlocks(uid, setBlocks);
    const unsubConvs = subscribeToConversations(uid, (list) => {
      setLiveConversationsCount(list.length);
    });
    return () => {
      unsubReqs();
      unsubBlocks();
      unsubConvs();
    };
  }, [refreshOwnFriendsCount, user?.uid]);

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

  const blockedSet = useMemo(() => new Set(blocks.map((b) => b.blockedId)), [blocks]);
  const selectedRel = useMemo(() => {
    if (!selectedFriend) {
      return { incomingReq: undefined, outgoingReq: undefined, isFriend: false, isBlocked: false };
    }
    const incomingReq = incomingReqs.find((r) => r.fromUid === selectedFriend.userId);
    const outgoingReq = outgoingReqs.find((r) => r.toUid === selectedFriend.userId);
    const isFriend = incomingReq?.status === 'accepted' || outgoingReq?.status === 'accepted';
    const isBlocked = blockedSet.has(selectedFriend.userId);
    return { incomingReq, outgoingReq, isFriend, isBlocked };
  }, [blockedSet, incomingReqs, outgoingReqs, selectedFriend]);

  const handleOpenOwnFriendsList = () => {
    if (!user?.uid) return;
    setFriendsModalTarget({
      uid: user.uid,
      name: profile?.displayName || user.displayName || undefined,
      count: liveFriendsCount,
    });
    setFriendsModalOpen(true);
  };

  const handleSelectFriend = (friend: PublicProfile) => {
    setFriendsModalOpen(false);
    if (friend.userId === user?.uid) return;
    if (friend.usernameLower && onOpenPublicProfile) {
      onOpenPublicProfile(friend.usernameLower);
    } else {
      setSelectedFriend(friend);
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

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName || '');
    setUsername(profile.username || '');
    setCountry(profile.country || '');
    setNativeLanguage(normalizeLanguageCode(profile.nativeLanguage, language));
    setEnglishLevel(profile.englishLevel || 'A1');
    setAvailability(profile.availability || 'open');
    setInterests(profile.interests || []);
    setBio(profile.bio || '');
    setLearningGoals(profile.learningGoals || '');
    setPatientConversations(Boolean(profile.patientConversations));
  }, [profile]);

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const validation = validateImageFile(file);
    if (validation === 'type') {
      setToast({ type: 'error', text: t.profile.photoErrorType });
      return;
    }
    if (validation === 'size') {
      setToast({ type: 'error', text: t.profile.photoErrorSize });
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      setCropSource(dataUrl);
    } catch {
      setToast({ type: 'error', text: t.profile.photoErrorSave });
    }
  };

  const handleConfirmCrop = async (croppedDataUrl: string) => {
    if (!user) return;
    try {
      const version = await uploadCustomAvatar(user.uid, croppedDataUrl);
      applyAvatarUpdate(true, version);
      setCropSource(null);
      setToast({ type: 'success', text: t.profile.photoSavedToast });
    } catch {
      setToast({ type: 'error', text: t.profile.photoErrorSave });
    }
  };

  const handleRemoveAvatar = async () => {
    if (!user) return;
    setRemovingAvatar(true);
    try {
      await removeCustomAvatar(user.uid);
      applyAvatarUpdate(false, 0);
      setToast({ type: 'success', text: t.profile.photoRemovedToast });
    } catch {
      setToast({ type: 'error', text: t.profile.photoErrorSave });
    } finally {
      setRemovingAvatar(false);
    }
  };

  const toggleInterest = (topic: string) => {
    setInterests((prev) => {
      if (prev.includes(topic)) return prev.filter((item) => item !== topic);
      if (prev.length >= FIELD_LIMITS.interestsMaxCount) return prev;
      return [...prev, topic];
    });
  };

  const handleAddCustomInterest = () => {
    const clean = customInterest.trim().slice(0, FIELD_LIMITS.interestItemMax);
    if (!clean) return;
    if (interests.length >= FIELD_LIMITS.interestsMaxCount) return;
    if (!interests.some((i) => i.toLowerCase() === clean.toLowerCase())) {
      setInterests((prev) => [...prev, clean]);
    }
    setCustomInterest('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (displayName.trim().length < FIELD_LIMITS.displayNameMin) {
      setToast({ type: 'error', text: t.onboarding.errorDisplayName });
      return;
    }

    const nextUsernameRaw = username.trim();
    const changingUsername =
      nextUsernameRaw.length > 0 &&
      normalizeUsername(nextUsernameRaw) !== (profile?.usernameLower || '');

    if (changingUsername) {
      const check = validateUsername(nextUsernameRaw);
      if (!check.valid) {
        setToast({
          type: 'error',
          text:
            check.error === 'length'
              ? t.profile.usernameInvalidLength
              : check.error === 'only_underscores'
                ? t.profile.usernameInvalidUnderscores
                : t.profile.usernameInvalidChars,
        });
        return;
      }
      if (usernameStatus === 'taken') {
        setToast({ type: 'error', text: t.profile.usernameTaken });
        return;
      }
    }

    setSaving(true);
    try {
      if (changingUsername) {
        const claimed = await claimOrChangeUsername(user.uid, nextUsernameRaw);
        applyUsernameUpdate(claimed.usernameLower);
      }

      await saveProfile(
        {
          displayName,
          photoURL: profile?.photoURL || user?.photoURL || '',
          country,
          nativeLanguage,
          englishLevel,
          interests,
          bio,
          learningGoals,
          patientConversations,
          availability,
        },
        true,
      );
      setEditing(false);
      setToast({
        type: 'success',
        text: changingUsername ? t.profile.usernameSavedToast : t.profile.savedSuccess,
      });
    } catch (err) {
      if (err instanceof Error && err.message === 'username_taken') {
        setToast({ type: 'error', text: t.profile.usernameTaken });
      } else {
        setToast({ type: 'error', text: t.profile.saveError });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCopyProfileLink = async () => {
    const shareUrl = getProfileShareUrl(profile?.username);
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setToast({ type: 'success', text: t.profile.linkCopiedToast });
    } catch {
      setToast({ type: 'success', text: shareUrl });
    }
  };

  const allInterests = Array.from(new Set([...SUGGESTED_INTERESTS, ...interests]));
  const currentName = profile?.displayName || user?.displayName || 'Learner';
  const currentLevel = profile?.englishLevel || 'A1';

  return (
    <div className="space-y-8 max-w-3xl">
      <header className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-navy-700/70">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {t.profile.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {t.profile.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="h-10 px-4 rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 hover:bg-slate-50 dark:hover:bg-navy-800 text-xs font-medium text-slate-900 dark:text-white inline-flex items-center gap-2 transition-colors active:scale-[0.98] cursor-pointer whitespace-nowrap"
        >
          {editing ? (
            <>
              <X className="w-3.5 h-3.5" />
              <span>{t.profile.cancelEdit}</span>
            </>
          ) : (
            <>
              <Edit3 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>{t.profile.editButton}</span>
            </>
          )}
        </button>
      </header>

      {/* Hidden native file input — opens gallery on mobile, file explorer on desktop */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={(e) => void handleFilePick(e)}
        className="sr-only"
        aria-label={t.profile.changePhoto}
      />

      {/* Profile Identity Card */}
      <Reveal>
        <section className="rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            <div className="relative w-fit shrink-0">
              <UserAvatar
                name={currentName}
                userId={user?.uid}
                photoURL={profile?.photoURL || user?.photoURL || ''}
                hasCustomAvatar={profile?.hasCustomAvatar}
                avatarUpdatedAt={profile?.avatarUpdatedAt}
                size="xl"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label={t.profile.changePhoto}
                className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-500 text-white border-2 border-white dark:border-navy-900 flex items-center justify-center shadow-sm transition-transform active:scale-95 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3 min-w-0 flex-1">
              <div className="space-y-1">
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900 dark:text-white truncate">
                  {currentName}
                </h2>
                {profile?.username ? (
                  <p className="font-mono text-sm text-blue-600 dark:text-blue-400">
                    {formatUsernameDisplay(profile.username)}
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditing(true)}
                    className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    {t.profile.usernameNotSet}
                  </button>
                )}
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {getCountryFlag(profile?.country)} {profile?.country || t.discover.noCountry}
                  <span aria-hidden="true"> · </span>
                  {getLanguageDisplayLabel(profile?.nativeLanguage)}
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono text-blue-600 dark:text-blue-400 font-medium">
                    {currentLevel}
                  </span>
                </p>
                {profile?.createdAt && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.profile.memberSince} {formatJoinDate(profile.createdAt, language)}
                  </p>
                )}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={handleOpenOwnFriendsList}
                    className="group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-950/70 hover:border-blue-400 dark:hover:border-blue-500/60 hover:bg-blue-600/5 dark:hover:bg-blue-500/10 transition-all active:scale-95 cursor-pointer"
                  >
                    <Users className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span className="font-mono text-sm font-semibold text-slate-900 dark:text-white tabular-nums">
                      {friendsCountLoaded ? liveFriendsCount : '—'}
                    </span>
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-300 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      {liveFriendsCount === 1 ? t.profile.friendsSingular : t.profile.friendsPlural}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-9 px-3.5 rounded-lg bg-blue-600/10 dark:bg-blue-500/15 hover:bg-blue-600/15 dark:hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{t.profile.changePhoto}</span>
                </button>

                {profile?.username && (
                  <button
                    type="button"
                    onClick={() => void handleCopyProfileLink()}
                    className="h-9 px-3 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-slate-700 dark:text-slate-300 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Link2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>{t.profile.copyLink}</span>
                  </button>
                )}

                {profile?.hasCustomAvatar && (
                  <button
                    type="button"
                    disabled={removingAvatar}
                    onClick={() => void handleRemoveAvatar()}
                    className="h-9 px-3 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-red-50 dark:hover:bg-red-950/30 text-slate-600 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t.profile.removePhoto}</span>
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {t.profile.photoHint}
              </p>
            </div>
          </div>

          {!editing && (
            <div className="pt-6 border-t border-slate-100 dark:border-navy-800 space-y-5 animate-msg-enter">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t.profile.bio}
                </p>
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {profile?.bio || t.discover.noBio}
                </p>
              </div>

              {profile?.learningGoals && (
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {t.profile.learningGoals}
                  </p>
                  <p className="text-sm text-slate-700 dark:text-slate-300">
                    {profile.learningGoals}
                  </p>
                </div>
              )}

              <div className="space-y-1.5">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {t.profile.interests}
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  {profile?.interests && profile.interests.length > 0
                    ? profile.interests.join(' · ')
                    : t.discover.noInterestsYet}
                </p>
              </div>

              {profile?.patientConversations && (
                <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                  {t.discover.patientBadge}
                </p>
              )}
            </div>
          )}

          {editing && (
            <form
              onSubmit={(e) => void handleSave(e)}
              className="pt-6 border-t border-slate-100 dark:border-navy-800 space-y-6 animate-msg-enter"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="prof-name"
                    className="block text-sm font-medium text-slate-900 dark:text-slate-200"
                  >
                    {t.profile.displayName}
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.displayNameMax}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <UsernameField
                  id="prof-username"
                  value={username}
                  currentUid={user?.uid}
                  currentUsername={profile?.username}
                  onChange={setUsername}
                  onStatusChange={setUsernameStatus}
                />

                <div className="space-y-1.5">
                  <label
                    htmlFor="prof-availability"
                    className="block text-sm font-medium text-slate-900 dark:text-slate-200"
                  >
                    {t.profile.availability}
                  </label>
                  <select
                    id="prof-availability"
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value as AvailabilityStatus)}
                    className="w-full h-11 px-3 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="open">{t.profile.availabilityOptions.open}</option>
                    <option value="busy">{t.profile.availabilityOptions.busy}</option>
                    <option value="away">{t.profile.availabilityOptions.away}</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="prof-country"
                    className="block text-sm font-medium text-slate-900 dark:text-slate-200"
                  >
                    {t.profile.country}
                  </label>
                  <select
                    id="prof-country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">{t.onboarding.selectOption}</option>
                    {COUNTRIES.map((item) => (
                      <option key={item} value={item}>
                        {getCountryFlag(item)} {item}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="prof-native"
                    className="block text-sm font-medium text-slate-900 dark:text-slate-200"
                  >
                    {t.profile.nativeLanguage}
                  </label>
                  <select
                    id="prof-native"
                    value={nativeLanguage}
                    onChange={(e) => setNativeLanguage(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 [color-scheme:light] dark:[color-scheme:dark]"
                  >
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
              </div>

              <div className="space-y-2">
                <span className="block text-sm font-medium text-slate-900 dark:text-slate-200">
                  {t.profile.englishLevel}
                </span>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {CEFR_LEVELS.map((level) => {
                    const selected = englishLevel === level;
                    return (
                      <button
                        key={level}
                        type="button"
                        onClick={() => setEnglishLevel(level)}
                        className={`h-11 rounded-lg border text-xs font-mono font-medium transition-all duration-150 cursor-pointer active:scale-95 ${
                          selected
                            ? 'border-blue-600 dark:border-blue-500 bg-blue-600/10 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                            : 'border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                        }`}
                      >
                        {level}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm font-medium text-slate-900 dark:text-slate-200">
                    {t.profile.interests}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {interests.length}/{FIELD_LIMITS.interestsMaxCount} {t.profile.interestsCount}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {allInterests.map((topic) => {
                    const active = interests.includes(topic);
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => toggleInterest(topic)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-all duration-150 cursor-pointer inline-flex items-center gap-1.5 active:scale-95 ${
                          active
                            ? 'border-blue-600 dark:border-blue-500 bg-blue-600 text-white'
                            : 'border-slate-200 dark:border-navy-700 text-slate-700 dark:text-slate-300 hover:border-blue-400 dark:hover:border-blue-500/60'
                        }`}
                      >
                        {active && <Check className="w-3 h-3" />}
                        <span>{topic}</span>
                      </button>
                    );
                  })}
                </div>

                {interests.length < FIELD_LIMITS.interestsMaxCount && (
                  <div className="flex gap-2 max-w-sm">
                    <input
                      type="text"
                      maxLength={FIELD_LIMITS.interestItemMax}
                      value={customInterest}
                      onChange={(e) => setCustomInterest(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomInterest();
                        }
                      }}
                      placeholder={t.profile.addCustomInterest}
                      className="flex-1 h-10 px-3 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomInterest}
                      className="h-10 px-3.5 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-slate-100 dark:hover:bg-navy-800 text-xs font-medium text-slate-900 dark:text-white inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t.profile.addButton}</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="prof-bio"
                  className="block text-sm font-medium text-slate-900 dark:text-slate-200"
                >
                  {t.profile.bio}
                </label>
                <textarea
                  id="prof-bio"
                  rows={3}
                  maxLength={FIELD_LIMITS.bioMax}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder={t.profile.bioPlaceholder}
                  className="w-full p-3.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
                <p className="text-xs text-slate-500 dark:text-slate-400 text-right tabular-nums">
                  {bio.length}/{FIELD_LIMITS.bioMax}
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="prof-goals"
                  className="block text-sm font-medium text-slate-900 dark:text-slate-200"
                >
                  {t.profile.learningGoals}
                </label>
                <input
                  id="prof-goals"
                  type="text"
                  maxLength={FIELD_LIMITS.learningGoalsMax}
                  value={learningGoals}
                  onChange={(e) => setLearningGoals(e.target.value)}
                  placeholder={t.profile.learningGoalsPlaceholder}
                  className="w-full h-11 px-3.5 rounded-lg border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <label className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50/70 dark:bg-navy-950/60 cursor-pointer">
                <input
                  type="checkbox"
                  checked={patientConversations}
                  onChange={(e) => setPatientConversations(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-blue-600 rounded"
                />
                <span className="space-y-0.5">
                  <span className="block text-sm font-medium text-slate-900 dark:text-white">
                    {t.profile.patientConversations}
                  </span>
                  <span className="block text-xs text-slate-600 dark:text-slate-400">
                    {t.profile.patientConversationsDesc}
                  </span>
                </span>
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="h-11 px-5 rounded-xl border border-slate-200 dark:border-navy-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-navy-800 cursor-pointer"
                >
                  {t.profile.cancelEdit}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-11 px-6 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.98] disabled:opacity-60 text-white text-sm font-medium transition-all cursor-pointer whitespace-nowrap"
                >
                  {saving ? t.profile.saving : t.profile.saveChanges}
                </button>
              </div>
            </form>
          )}
        </section>
      </Reveal>

      {/* Progress */}
      <Reveal delayMs={80}>
        <section className="rounded-2xl border border-slate-200 dark:border-navy-700/80 bg-white dark:bg-navy-900 p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            {t.profile.progressSection}
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-6">
            <button
              type="button"
              onClick={handleOpenOwnFriendsList}
              className="text-left group cursor-pointer rounded-xl -m-2 p-2 hover:bg-slate-50 dark:hover:bg-navy-850/70 transition-colors"
            >
              <p className="font-mono text-2xl font-medium text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 tabular-nums transition-colors">
                {friendsCountLoaded ? liveFriendsCount : '—'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 group-hover:text-blue-600/80 dark:group-hover:text-blue-400/80 mt-1 transition-colors">
                {t.profile.friendsCount}
              </p>
            </button>
            <div>
              <p className="font-mono text-2xl font-medium text-slate-900 dark:text-white tabular-nums">
                {Math.max(account?.conversationsStarted ?? 0, liveConversationsCount)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {t.profile.conversationsStarted}
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-medium text-slate-900 dark:text-white tabular-nums">
                {account?.readingArticlesRead ?? 0}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {t.profile.articlesRead}
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-medium text-slate-900 dark:text-white tabular-nums">
                {account?.readingMinutesTotal ?? 0}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {t.profile.readingMinutes}
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-medium text-slate-900 dark:text-white tabular-nums">
                {account?.savedWordsCount ?? 0}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {t.profile.savedWords}
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400 pt-4 border-t border-slate-100 dark:border-navy-800">
            {t.profile.historyEmpty}
          </p>
        </section>
      </Reveal>

      <AvatarCropModal
        sourceDataUrl={cropSource}
        title={t.profile.cropTitle}
        hint={t.profile.cropHint}
        cancelLabel={t.profile.cropCancel}
        saveLabel={t.profile.cropSave}
        savingLabel={t.profile.cropSaving}
        onCancel={() => setCropSource(null)}
        onConfirm={handleConfirmCrop}
      />

      <FriendsListModal
        open={friendsModalOpen}
        targetUid={friendsModalTarget?.uid ?? null}
        targetName={friendsModalTarget?.name}
        isOwnProfile={friendsModalTarget?.uid === user?.uid}
        totalCount={friendsModalTarget?.uid === user?.uid ? liveFriendsCount : friendsModalTarget?.count ?? null}
        onClose={() => setFriendsModalOpen(false)}
        onSelectFriend={handleSelectFriend}
      />

      <UserProfileModal
        profile={selectedFriend}
        currentUid={user?.uid ?? ''}
        incomingReq={selectedRel.incomingReq}
        outgoingReq={selectedRel.outgoingReq}
        isFriend={selectedRel.isFriend}
        isBlocked={selectedRel.isBlocked}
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
          if (!user?.uid || !onOpenConversation) return;
          void getOrCreateConversation(user.uid, partner.userId)
            .then((conv) => onOpenConversation(conv.conversationId, partner, conv))
            .catch((err) => setToast({ type: 'error', text: getSocialErrorText(err) }));
        }}
        onSendRequest={(toUid) => {
          if (!user?.uid) return;
          void sendFriendRequest(user.uid, toUid)
            .then(() => setToast({ type: 'success', text: t.discover.requestSentToast }))
            .catch((err) => setToast({ type: 'error', text: getSocialErrorText(err) }));
        }}
        onAcceptRequest={(reqId) => {
          void respondToFriendRequest(reqId, 'accepted')
            .then(() => {
              setToast({ type: 'success', text: t.discover.requestAcceptedToast });
              if (user?.uid) void refreshOwnFriendsCount(user.uid);
            })
            .catch((err) => setToast({ type: 'error', text: getSocialErrorText(err) }));
        }}
        onDeclineRequest={(reqId) => void respondToFriendRequest(reqId, 'declined')}
        onRemoveOrCancel={(reqId) => {
          void deleteFriendRequest(reqId)
            .then(() => {
              if (user?.uid) void refreshOwnFriendsCount(user.uid);
            })
            .catch(() => setToast({ type: 'error', text: t.auth.errorGeneric }));
        }}
        onToggleBlock={(targetUid, blocked) => {
          if (!user?.uid) return;
          if (blocked) {
            void unblockUser(user.uid, targetUid);
          } else {
            void blockUser(user.uid, targetUid).then(() => {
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
