import { useEffect, useState } from 'react';
import { Ban, Check, Link2, Lock, MessageSquare, UserMinus, UserPlus, X } from 'lucide-react';
import { useI18n } from '../../contexts/I18nContext.tsx';
import { FriendRequest, PublicProfile } from '../../types/user.ts';
import { getCountryFlag, isUserOnline } from '../../utils/countries.ts';
import { formatUsernameDisplay, getProfileShareUrl } from '../../utils/username.ts';
import { getLanguageDisplayLabel } from '../../utils/languages.ts';
import { UserAvatar } from '../common/UserAvatar.tsx';

interface UserProfileModalProps {
  profile: PublicProfile | null;
  currentUid: string;
  incomingReq?: FriendRequest;
  outgoingReq?: FriendRequest;
  isFriend: boolean;
  isBlocked: boolean;
  friendsCount?: number | null;
  onOpenFriendsList?: (target: PublicProfile) => void;
  onClose: () => void;
  onStartChat: (partner: PublicProfile) => void;
  onSendRequest: (toUid: string) => void;
  onAcceptRequest: (requestId: string) => void;
  onDeclineRequest: (requestId: string) => void;
  onRemoveOrCancel: (requestId: string) => void;
  onToggleBlock: (targetUid: string, currentlyBlocked: boolean) => void;
}

export function UserProfileModal({
  profile,
  incomingReq,
  outgoingReq,
  isFriend,
  isBlocked,
  friendsCount,
  onOpenFriendsList,
  onClose,
  onStartChat,
  onSendRequest,
  onAcceptRequest,
  onDeclineRequest,
  onRemoveOrCancel,
  onToggleBlock,
}: UserProfileModalProps) {
  const { t } = useI18n();
  const [closing, setClosing] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setClosing(false);
    setCopied(false);
  }, [profile?.userId]);

  useEffect(() => {
    if (!closing) return;
    const timer = window.setTimeout(() => {
      onClose();
      setClosing(false);
    }, 170);
    return () => window.clearTimeout(timer);
  }, [closing, onClose]);

  if (!profile) return null;

  const online = isUserOnline(profile.lastSeenAt, profile.showOnlineStatus);
  const canStartChat =
    !isBlocked && (profile.messagePrivacy !== 'friends' || isFriend);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-sm ${
        closing ? 'animate-backdrop-exit' : 'animate-backdrop-enter'
      }`}
      onClick={() => setClosing(true)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-md rounded-2xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-navy-900 p-6 space-y-5 max-h-[88vh] overflow-y-auto ${
          closing ? 'animate-modal-exit' : 'animate-modal-enter'
        }`}
      >
        <div className="flex items-start justify-between gap-4">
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
            <div className="min-w-0 space-y-0.5">
              <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white truncate">
                {profile.displayName}
              </h3>
              {profile.username && (
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-blue-600 dark:text-blue-400 truncate">
                    {formatUsernameDisplay(profile.username)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const url = getProfileShareUrl(profile.username);
                      if (!url) return;
                      void navigator.clipboard?.writeText(url);
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 1800);
                    }}
                    title={t.profile.copyLink}
                    className="text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 cursor-pointer shrink-0"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Link2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
              )}
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {getCountryFlag(profile.country)} {profile.country || t.discover.noCountry}
              </p>
              {online && (
                <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  {t.discover.online}
                </p>
              )}
              {typeof friendsCount === 'number' && onOpenFriendsList && (
                <button
                  type="button"
                  onClick={() => onOpenFriendsList(profile)}
                  className="pt-0.5 inline-flex items-baseline gap-1 text-xs hover:opacity-80 transition-opacity cursor-pointer"
                >
                  <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                    {friendsCount}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {friendsCount === 1 ? t.profile.friendsSingular : t.profile.friendsPlural}
                  </span>
                </button>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setClosing(true)}
            aria-label={t.discover.close}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 dark:hover:bg-navy-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300 pt-3 border-t border-slate-100 dark:border-navy-800">
          <span>
            {t.discover.speaksLabel}:{' '}
            <strong className="font-medium text-slate-900 dark:text-white">
              {getLanguageDisplayLabel(profile.nativeLanguage)}
            </strong>
          </span>
          <span>
            {t.discover.levelLabel}:{' '}
            <strong className="font-mono font-medium text-blue-600 dark:text-blue-400">
              {profile.englishLevel} — {t.levels[profile.englishLevel]}
            </strong>
          </span>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.profile.bio}
          </p>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {profile.bio || t.discover.noBio}
          </p>
        </div>

        {profile.learningGoals && (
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
            {profile.interests.length > 0
              ? profile.interests.join(' · ')
              : t.discover.noInterestsYet}
          </p>
        </div>

        {profile.patientConversations && (
          <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
            {t.discover.patientBadge}
          </p>
        )}

        {/* Primary Social Actions */}
        <div className="pt-4 border-t border-slate-100 dark:border-navy-800 space-y-2.5">
          {!isBlocked && canStartChat && (
            <button
              type="button"
              onClick={() => {
                onStartChat(profile);
                setClosing(true);
              }}
              className="w-full h-11 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.98] text-white text-sm font-medium inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <MessageSquare className="w-4 h-4" />
              <span>{t.discover.startChat}</span>
            </button>
          )}
          {!isBlocked && !canStartChat && (
            <p className="w-full py-2.5 px-3 rounded-xl border border-slate-200 dark:border-navy-700 bg-slate-50 dark:bg-navy-950 text-xs text-slate-600 dark:text-slate-400 flex items-center justify-center gap-1.5">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>{t.discover.friendsOnlyHint}</span>
            </p>
          )}

          {!isBlocked && !isFriend && incomingReq?.status === 'pending' && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onAcceptRequest(incomingReq.requestId)}
                className="h-10 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{t.discover.accept}</span>
              </button>
              <button
                type="button"
                onClick={() => onDeclineRequest(incomingReq.requestId)}
                className="h-10 rounded-xl border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                {t.discover.decline}
              </button>
            </div>
          )}

          {!isBlocked && !isFriend && !incomingReq && outgoingReq?.status === 'pending' && (
            <button
              type="button"
              onClick={() => onRemoveOrCancel(outgoingReq.requestId)}
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-xs font-medium text-slate-700 dark:text-slate-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>{t.discover.cancelRequest}</span>
            </button>
          )}

          {!isBlocked && !isFriend && !incomingReq && !outgoingReq && (
            <button
              type="button"
              onClick={() => onSendRequest(profile.userId)}
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-xs font-medium text-slate-900 dark:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>{t.discover.addFriend}</span>
            </button>
          )}

          {!isBlocked && isFriend && (incomingReq || outgoingReq) && (
            <button
              type="button"
              onClick={() => onRemoveOrCancel((incomingReq || outgoingReq)!.requestId)}
              className="w-full h-10 rounded-xl border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-xs font-medium text-slate-600 dark:text-slate-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <UserMinus className="w-3.5 h-3.5" />
              <span>{t.discover.removeFriend}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleBlock(profile.userId, isBlocked)}
            className="w-full h-9 rounded-lg text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Ban className="w-3.5 h-3.5" />
            <span>{isBlocked ? t.conversation.unblockUser : t.discover.blockUser}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
