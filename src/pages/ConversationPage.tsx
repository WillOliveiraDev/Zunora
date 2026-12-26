import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  Ban,
  Check,
  CheckCheck,
  ChevronLeft,
  Maximize2,
  MessageSquare,
  Mic,
  Minimize2,
  MoreVertical,
  Search,
  Send,
  Smile,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { QueryDocumentSnapshot } from 'firebase/firestore';
import { useAuth } from '../contexts/AuthContext.tsx';
import { useI18n } from '../contexts/I18nContext.tsx';
import { fetchPublicProfileById } from '../firebase/profileService.ts';
import {
  blockUser,
  deleteFriendRequest,
  deleteMessageForEveryone,
  deleteMessageForMe,
  loadOlderMessages,
  markConversationRead,
  markMessagesRead,
  respondToFriendRequest,
  sendAudioMessage,
  sendFriendRequest,
  sendTextMessage,
  subscribeToBlocks,
  subscribeToConversations,
  subscribeToFriendRequests,
  subscribeToMessages,
  unblockUser,
} from '../firebase/socialService.ts';
import {
  ChatMessage,
  Conversation,
  FIELD_LIMITS,
  FriendRequest,
  HelperAction,
  HelperContextItem,
  HelperPreferences,
  PublicProfile,
  UserBlock,
} from '../types/user.ts';
import {
  DEFAULT_HELPER_PREFERENCES,
  loadHelperPreferences,
  saveHelperPreferences,
} from '../services/helperService.ts';
import {
  formatConversationTimestamp,
  formatTimeShort,
  getCountryFlag,
  isUserOnline,
} from '../utils/countries.ts';
import { formatUsernameDisplay, normalizeUsername } from '../utils/username.ts';
import { Toast } from '../components/common/Toast.tsx';
import { UserAvatar } from '../components/common/UserAvatar.tsx';
import { AudioMessagePlayer } from '../components/conversation/AudioMessagePlayer.tsx';
import { ConfirmDeleteModal } from '../components/conversation/ConfirmDeleteModal.tsx';
import { HelperPanel } from '../components/conversation/HelperPanel.tsx';
import { VoiceRecorderBar } from '../components/conversation/VoiceRecorderBar.tsx';
import { UserProfileModal } from '../components/social/UserProfileModal.tsx';

const QUICK_EMOJIS = ['😊', '👋', '👍', '😄', '🙌', '❤️', '🙏', '✨', '🌍', '📚', '☕', '🎉'];

interface ConversationPageProps {
  initialConversationId?: string | null;
  initialPartner?: PublicProfile | null;
  initialConversation?: Conversation | null;
  onInitialConsumed?: () => void;
}

export function ConversationPage({
  initialConversationId,
  initialPartner,
  initialConversation,
  onInitialConsumed,
}: ConversationPageProps) {
  const { user, profile } = useAuth();
  const { t, language } = useI18n();
  const uid = user?.uid ?? '';

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [fallbackConv, setFallbackConv] = useState<Conversation | null>(initialConversation ?? null);
  const [loadingConvs, setLoadingConvs] = useState(true);
  const [partnerProfiles, setPartnerProfiles] = useState<Record<string, PublicProfile>>({});
  const [activeConvId, setActiveConvId] = useState<string | null>(initialConversationId ?? null);
  const [search, setSearch] = useState('');

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [olderMessages, setOlderMessages] = useState<ChatMessage[]>([]);
  const [hasMoreOlder, setHasMoreOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [hasNewBelow, setHasNewBelow] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [recordingAudio, setRecordingAudio] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [helperPrefs, setHelperPrefs] = useState<HelperPreferences>(DEFAULT_HELPER_PREFERENCES);
  const [helperOpen, setHelperOpen] = useState(false);
  const [helperSeed, setHelperSeed] = useState<{
    text: string;
    action: HelperAction;
    nonce: number;
  } | null>(null);
  const [openMenuMsgId, setOpenMenuMsgId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{
    message: ChatMessage;
    mode: 'me' | 'everyone';
  } | null>(null);
  const [deletingMsg, setDeletingMsg] = useState(false);

  const [incomingReqs, setIncomingReqs] = useState<FriendRequest[]>([]);
  const [outgoingReqs, setOutgoingReqs] = useState<FriendRequest[]>([]);
  const [blocks, setBlocks] = useState<UserBlock[]>([]);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Load saved Helper preferences for the signed-in user
  useEffect(() => {
    if (!uid) return;
    setHelperPrefs(loadHelperPreferences(uid));
  }, [uid]);

  const updateHelperPrefs = (patch: Partial<HelperPreferences>) => {
    setHelperPrefs((prev) => {
      const next = { ...prev, ...patch };
      if (uid) saveHelperPreferences(uid, next);
      return next;
    });
  };

  const openMessageInHelper = (text: string, defaultAction: HelperAction) => {
    setOpenMenuMsgId(null);
    setHelperSeed({ text, action: defaultAction, nonce: Date.now() });
    setHelperOpen(true);
  };

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const fetchedPartnerIdsRef = useRef<Set<string>>(new Set());
  const oldestDocRef = useRef<QueryDocumentSnapshot | null>(null);
  const lastNewestMsgIdRef = useRef<string | null>(null);
  const initialLoadDoneRef = useRef(false);

  // Seed initial partner & conversation if opened from Discover/Home/PublicProfile
  useEffect(() => {
    if (initialPartner) {
      fetchedPartnerIdsRef.current.add(initialPartner.userId);
      setPartnerProfiles((prev) => ({ ...prev, [initialPartner.userId]: initialPartner }));
    }
    if (initialConversation) {
      setFallbackConv(initialConversation);
    }
    if (initialConversationId) {
      setActiveConvId(initialConversationId);
      onInitialConsumed?.();
    }
  }, [initialConversation, initialConversationId, initialPartner, onInitialConsumed]);

  // Subscribe to conversations list
  useEffect(() => {
    if (!uid) return;
    setLoadingConvs(true);
    const unsub = subscribeToConversations(uid, (list) => {
      setConversations(list);
      setLoadingConvs(false);
    });
    return unsub;
  }, [uid]);

  // Subscribe to friend requests & blocks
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

  // Fetch missing partner public profiles
  useEffect(() => {
    if (!uid || conversations.length === 0) return;
    const missing = conversations
      .map((c) => (c.userOneId === uid ? c.userTwoId : c.userOneId))
      .filter((partnerId) => !partnerProfiles[partnerId] && !fetchedPartnerIdsRef.current.has(partnerId));

    if (missing.length === 0) return;
    missing.forEach((id) => fetchedPartnerIdsRef.current.add(id));
    let active = true;
    void Promise.all(missing.map((id) => fetchPublicProfileById(id))).then((results) => {
      if (!active) return;
      setPartnerProfiles((prev) => {
        const next = { ...prev };
        results.forEach((p) => {
          if (p) next[p.userId] = p;
        });
        return next;
      });
    });
    return () => {
      active = false;
    };
  }, [conversations, partnerProfiles, uid]);

  const mergedConversations = useMemo(() => {
    if (!fallbackConv) return conversations;
    if (conversations.some((c) => c.conversationId === fallbackConv.conversationId)) {
      return conversations;
    }
    return [fallbackConv, ...conversations];
  }, [conversations, fallbackConv]);

  const activeConversation = useMemo(
    () => mergedConversations.find((c) => c.conversationId === activeConvId) ?? null,
    [activeConvId, mergedConversations],
  );

  const activePartnerId = activeConversation
    ? activeConversation.userOneId === uid
      ? activeConversation.userTwoId
      : activeConversation.userOneId
    : null;
  const activePartner = activePartnerId ? partnerProfiles[activePartnerId] ?? null : null;

  const blockedSet = useMemo(() => new Set(blocks.map((b) => b.blockedId)), [blocks]);
  const isActiveBlocked = activePartnerId ? blockedSet.has(activePartnerId) : false;

  // Subscribe to latest messages for active conversation
  useEffect(() => {
    setOlderMessages([]);
    setHasMoreOlder(false);
    setHasNewBelow(false);
    setOpenMenuMsgId(null);
    setPendingDelete(null);
    setRecordingAudio(false);
    setEmojiOpen(false);
    setHelperSeed(null);
    oldestDocRef.current = null;
    lastNewestMsgIdRef.current = null;
    initialLoadDoneRef.current = false;

    if (!activeConvId) {
      setMessages([]);
      setIsExpanded(false);
      setHelperOpen(false);
      return;
    }
    setLoadingMessages(true);
    const unsub = subscribeToMessages(activeConvId, (list, meta) => {
      setMessages(list);
      if (!oldestDocRef.current) {
        oldestDocRef.current = meta.oldestDoc;
        setHasMoreOlder(meta.hasMore);
      }
      setLoadingMessages(false);
    });
    return unsub;
  }, [activeConvId]);

  const combinedMessages = useMemo(() => {
    if (olderMessages.length === 0) return messages;
    const seen = new Set<string>();
    const out: ChatMessage[] = [];
    for (const m of olderMessages) {
      if (!seen.has(m.messageId)) {
        seen.add(m.messageId);
        out.push(m);
      }
    }
    for (const m of messages) {
      if (!seen.has(m.messageId)) {
        seen.add(m.messageId);
        out.push(m);
      }
    }
    return out;
  }, [messages, olderMessages]);

  const handleLoadOlder = async () => {
    if (!activeConvId || !oldestDocRef.current || loadingOlder) return;
    const el = scrollContainerRef.current;
    const prevScrollHeight = el?.scrollHeight ?? 0;

    setLoadingOlder(true);
    try {
      const res = await loadOlderMessages(activeConvId, oldestDocRef.current, 30);
      oldestDocRef.current = res.oldestDoc;
      setHasMoreOlder(res.hasMore);
      if (res.messages.length > 0) {
        setOlderMessages((prev) => [...res.messages, ...prev]);
        requestAnimationFrame(() => {
          if (el) {
            el.scrollTop = el.scrollHeight - prevScrollHeight;
          }
        });
      }
    } catch {
      setToast({ type: 'error', text: t.auth.errorGeneric });
    } finally {
      setLoadingOlder(false);
    }
  };

  // Mark conversation & unread messages as read when open
  useEffect(() => {
    if (!activeConversation || !uid) return;
    void markConversationRead(activeConversation, uid);
    if (messages.length > 0) {
      void markMessagesRead(activeConversation.conversationId, messages, uid);
    }
  }, [activeConversation, messages, uid]);

  // Smart auto-scroll & floating new-messages indicator
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el || messages.length === 0) return;

    const newest = messages[messages.length - 1];
    const isNewMessage = lastNewestMsgIdRef.current !== newest.messageId;
    lastNewestMsgIdRef.current = newest.messageId;

    if (!initialLoadDoneRef.current) {
      initialLoadDoneRef.current = true;
      requestAnimationFrame(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' });
      });
      return;
    }

    if (!isNewMessage) return;

    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < 220 || newest.senderId === uid) {
      setHasNewBelow(false);
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    } else {
      setHasNewBelow(true);
    }
  }, [messages, uid]);

  const handleScrollStream = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (distanceFromBottom < 120 && hasNewBelow) {
      setHasNewBelow(false);
    }
  };

  const scrollToLatest = () => {
    setHasNewBelow(false);
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  };

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qUsername = normalizeUsername(search);
    if (!q) return mergedConversations;
    return mergedConversations.filter((conv) => {
      const partnerId = conv.userOneId === uid ? conv.userTwoId : conv.userOneId;
      const partner = partnerProfiles[partnerId];
      const name = partner?.displayName?.toLowerCase() ?? '';
      const country = partner?.country?.toLowerCase() ?? '';
      const handle = partner?.usernameLower ?? '';
      return (
        name.includes(q) ||
        country.includes(q) ||
        (qUsername.length > 0 && handle.includes(qUsername)) ||
        conv.lastMessageText.toLowerCase().includes(q)
      );
    });
  }, [mergedConversations, partnerProfiles, search, uid]);

  const handleSendText = async (textToSend?: string) => {
    if (!activeConversation || !uid || isActiveBlocked) return;
    const text = (textToSend ?? draft).trim();
    if (!text) return;

    setSending(true);
    setEmojiOpen(false);
    if (!textToSend) setDraft('');

    try {
      await sendTextMessage({
        conversation: activeConversation,
        senderId: uid,
        text,
      });
    } catch {
      if (!textToSend) setDraft(text);
      setToast({ type: 'error', text: t.auth.errorGeneric });
    } finally {
      setSending(false);
    }
  };

  const visibleMessages = useMemo(
    () => combinedMessages.filter((m) => !m.deletedFor?.includes(uid)),
    [combinedMessages, uid],
  );

  // Send at most the last 6 non-deleted text messages as limited Helper context
  const helperContext: HelperContextItem[] = useMemo(() => {
    return visibleMessages
      .filter((m) => !m.deletedForEveryone && m.type === 'text' && m.text.trim().length > 0)
      .slice(-6)
      .map((m) => ({
        role: m.senderId === uid ? 'me' : 'partner',
        text: m.text.trim().slice(0, 400),
      }));
  }, [uid, visibleMessages]);

  const handleSendAudio = async (payload: {
    dataUrl: string;
    mimeType: string;
    durationSec: number;
  }) => {
    if (!activeConversation || !uid || isActiveBlocked) return;
    await sendAudioMessage({
      conversation: activeConversation,
      senderId: uid,
      dataUrl: payload.dataUrl,
      mimeType: payload.mimeType,
      durationSec: payload.durationSec,
    });
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete || !activeConversation || !uid) return;
    const { message, mode } = pendingDelete;
    setDeletingMsg(true);
    try {
      if (mode === 'me') {
        await deleteMessageForMe(activeConversation.conversationId, message.messageId, uid);
      } else {
        const latestMsg = combinedMessages[combinedMessages.length - 1];
        const isLatest = latestMsg?.messageId === message.messageId;
        await deleteMessageForEveryone({
          conversation: activeConversation,
          message,
          senderId: uid,
          isLatest,
        });
      }
      setPendingDelete(null);
      setOpenMenuMsgId(null);
      setToast({ type: 'success', text: t.conversation.deletedToast });
    } catch {
      setToast({ type: 'error', text: t.auth.errorGeneric });
    } finally {
      setDeletingMsg(false);
    }
  };

  const getRel = (targetUid: string) => {
    const incomingReq = incomingReqs.find((r) => r.fromUid === targetUid);
    const outgoingReq = outgoingReqs.find((r) => r.toUid === targetUid);
    const isFriend = incomingReq?.status === 'accepted' || outgoingReq?.status === 'accepted';
    return { incomingReq, outgoingReq, isFriend };
  };

  const activeRel = activePartner ? getRel(activePartner.userId) : { incomingReq: undefined, outgoingReq: undefined, isFriend: false };

  return (
    <div
      className="relative flex-1 min-h-0 flex flex-col bg-white dark:bg-[#090D18]"
      onClick={() => {
        if (openMenuMsgId) setOpenMenuMsgId(null);
      }}
    >
      {/* Three-Area Workspace Body (Nav rail is handled by AppShell at extreme left):
          Left (~35%): Contact List | Right (~65%): Active Conversation */}
      <section className="relative flex-1 min-h-0 flex h-[calc(100dvh-66px-4rem-env(safe-area-inset-bottom))] md:h-[100dvh]">
        {/* Área 2 — Contact / Conversations List (Left ~35% on desktop / Fullscreen list on mobile & tablet) */}
        <aside
          aria-label={t.conversation.title}
          className={`flex-col border-r-0 lg:border-r border-slate-200/80 dark:border-navy-700/80 bg-white dark:bg-[#0C1222] min-h-0 shrink-0 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            activeConvId ? 'hidden lg:flex' : 'flex w-full h-full'
          } ${
            isExpanded
              ? 'lg:w-0 lg:min-w-0 lg:max-w-0 lg:opacity-0 lg:overflow-hidden lg:border-r-0 lg:pointer-events-none'
              : 'lg:w-[35%] lg:min-w-[300px] lg:max-w-[440px] lg:opacity-100'
          }`}
        >
          {/* Search Header (no large page title) */}
          <div className="h-16 px-3.5 border-b border-slate-200/80 dark:border-navy-700/80 flex items-center shrink-0">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.conversation.searchPlaceholder}
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-slate-100 dark:bg-[#090D18] border border-transparent focus:border-[#426BFF] dark:focus:border-[#9565F5] text-xs text-slate-900 dark:text-[#F5F6FA] placeholder:text-slate-400 focus:outline-none transition-colors"
              />
            </div>
          </div>

          {/* Conversations Stream (independent vertical scroll) */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100/80 dark:divide-navy-800/70">
            {loadingConvs && (
              <div className="p-4 space-y-3">
                {[0, 1, 2].map((idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full bg-slate-100 dark:bg-navy-800 animate-skeleton shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-24 rounded bg-slate-100 dark:bg-navy-800 animate-skeleton" />
                      <div className="h-2.5 w-36 rounded bg-slate-100 dark:bg-navy-800/80 animate-skeleton" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!loadingConvs && filteredConversations.length === 0 && (
              <div className="h-full flex flex-col items-center justify-center p-6 text-center gap-2">
                <MessageSquare className="w-7 h-7 text-slate-400 dark:text-slate-500" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {t.conversation.chatsEmpty}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-[220px]">
                  {t.conversation.chatsEmptyHint}
                </p>
              </div>
            )}

            {!loadingConvs &&
              filteredConversations.map((conv) => {
                const partnerId = conv.userOneId === uid ? conv.userTwoId : conv.userOneId;
                const partner = partnerProfiles[partnerId];
                const unread = conv.userOneId === uid ? conv.userOneUnread : conv.userTwoUnread;
                const selected = conv.conversationId === activeConvId;
                const online = isUserOnline(partner?.lastSeenAt, partner?.showOnlineStatus);

                const preview =
                  conv.lastMessageType === 'audio'
                    ? `🎤 ${t.conversation.audioPreview}`
                    : conv.lastMessageType === 'deleted'
                      ? t.conversation.deletedPreview
                      : conv.lastMessageType === 'image'
                        ? t.conversation.legacyImageRemoved
                        : conv.lastMessageText || t.conversation.noMessagesYet;

                return (
                  <button
                    key={conv.conversationId}
                    type="button"
                    onClick={() => setActiveConvId(conv.conversationId)}
                    aria-current={selected ? 'true' : undefined}
                    className={`relative w-full px-4 py-3.5 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-gradient-to-r from-[#315BDB]/10 to-[#713CEB]/10 dark:from-[#426BFF]/16 dark:to-[#713CEB]/16'
                        : 'hover:bg-slate-50 dark:hover:bg-navy-800/45'
                    }`}
                  >
                    {selected && (
                      <span
                        aria-hidden="true"
                        className="animate-nav-indicator zunora-accent-bar-v absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-9 rounded-r-full"
                      />
                    )}

                    <UserAvatar
                      name={partner?.displayName || '...'}
                      userId={partnerId}
                      photoURL={partner?.photoURL}
                      hasCustomAvatar={partner?.hasCustomAvatar}
                      avatarUpdatedAt={partner?.avatarUpdatedAt}
                      isOnline={online}
                      size="md"
                    />

                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-[#F5F6FA] truncate">
                          {partner?.displayName || '...'}{' '}
                          {partner?.country && (
                            <span className="text-xs font-normal">
                              {getCountryFlag(partner.country)}
                            </span>
                          )}
                        </span>
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 tabular-nums shrink-0">
                          {formatConversationTimestamp(conv.lastMessageAt, language)}
                        </span>
                      </div>

                      {partner?.username && (
                        <p className="font-mono text-[11px] text-[#315BDB]/90 dark:text-[#9565F5]/90 truncate">
                          {formatUsernameDisplay(partner.username)}
                        </p>
                      )}

                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-xs truncate ${
                            unread > 0
                              ? 'font-medium text-slate-900 dark:text-[#F5F6FA]'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {conv.lastMessageSenderId === uid && conv.lastMessageType !== 'none'
                            ? `${t.conversation.youPrefix}: ${preview}`
                            : preview}
                        </span>
                        {unread > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1.5 rounded-full bg-gradient-to-r from-[#315BDB] to-[#713CEB] text-white text-[10px] font-semibold flex items-center justify-center tabular-nums shrink-0 shadow-xs">
                            {unread > 99 ? '99+' : unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
          </div>
        </aside>

        {/* Área 3 — Active Chat Thread (Right ~65% on desktop / Fullscreen overlay on mobile & tablet) */}
        <div
          className={`flex-1 min-w-0 flex-col min-h-0 bg-slate-50/75 dark:bg-[#070B14] transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            activeConvId
              ? 'flex fixed inset-0 md:left-[64px] z-50 w-full md:w-auto h-[100dvh] lg:static lg:inset-auto lg:z-auto lg:h-full'
              : 'hidden lg:flex lg:h-full'
          }`}
        >
          {!activeConversation ? (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#315BDB]/12 to-[#713CEB]/15 dark:from-[#426BFF]/18 dark:to-[#713CEB]/22 border border-[#426BFF]/15 dark:border-[#9565F5]/20 flex items-center justify-center">
                <MessageSquare className="w-7 h-7 text-[#315BDB] dark:text-[#9565F5]" />
              </div>
              <div className="space-y-1.5 max-w-sm">
                <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-[#F5F6FA]">
                  {t.conversation.selectPromptTitle}
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t.conversation.selectPromptDesc}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-0 h-full flex flex-col">
              {/* Chat Header */}
              <header className="min-h-[64px] pt-[env(safe-area-inset-top)] lg:pt-0 px-3 sm:px-5 border-b border-slate-200/80 dark:border-navy-700/80 bg-white dark:bg-[#0C1222] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2 min-w-0 h-16">
                  <button
                    type="button"
                    onClick={() => setActiveConvId(null)}
                    aria-label={t.conversation.backLabel}
                    className="lg:hidden w-9 h-9 rounded-xl flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800 active:scale-95 transition-all cursor-pointer shrink-0"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => activePartner && setProfileModalOpen(true)}
                    className="flex items-center gap-3 min-w-0 cursor-pointer text-left rounded-xl hover:bg-slate-50 dark:hover:bg-navy-800/50 pr-2 py-1 transition-colors"
                  >
                    <UserAvatar
                      name={activePartner?.displayName || '...'}
                      userId={activePartnerId ?? undefined}
                      photoURL={activePartner?.photoURL}
                      hasCustomAvatar={activePartner?.hasCustomAvatar}
                      avatarUpdatedAt={activePartner?.avatarUpdatedAt}
                      isOnline={isUserOnline(activePartner?.lastSeenAt, activePartner?.showOnlineStatus)}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="font-display text-sm font-semibold text-slate-900 dark:text-[#F5F6FA] truncate">
                        {activePartner?.displayName || '...'}{' '}
                        {activePartner?.country && (
                          <span className="text-xs font-normal" title={activePartner.country}>
                            {getCountryFlag(activePartner.country)}
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] truncate flex items-center gap-1.5">
                        {activePartner?.username && (
                          <span className="font-mono text-[#315BDB] dark:text-[#9565F5]">
                            {formatUsernameDisplay(activePartner.username)}
                          </span>
                        )}
                        {activePartner?.username && (
                          <span className="text-slate-300 dark:text-navy-600">·</span>
                        )}
                        {isUserOnline(activePartner?.lastSeenAt, activePartner?.showOnlineStatus) ? (
                          <span className="text-emerald-600 dark:text-emerald-400">
                            {t.conversation.online}
                          </span>
                        ) : (
                          <span className="text-slate-500 dark:text-slate-400">
                            {t.conversation.offline}
                          </span>
                        )}
                      </p>
                    </div>
                  </button>
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setHelperOpen((v) => !v)}
                    aria-label={t.helper.buttonLabel}
                    title={t.helper.subtitle}
                    className={`h-9 px-2.5 sm:px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      helperOpen && helperPrefs.enabled
                        ? 'border-[#713CEB]/50 bg-gradient-to-r from-[#315BDB]/12 to-[#713CEB]/15 text-[#315BDB] dark:text-[#A882FA]'
                        : 'border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#315BDB] dark:text-[#9565F5]" />
                    <span className="hidden sm:inline">{t.helper.buttonLabel}</span>
                    {!helperPrefs.enabled && (
                      <span className="hidden md:inline text-[10px] opacity-60">OFF</span>
                    )}
                  </button>

                  {activePartner && (
                    <button
                      type="button"
                      onClick={() => setProfileModalOpen(true)}
                      aria-label={t.conversation.viewProfile}
                      title={t.conversation.viewProfile}
                      className="h-9 px-2.5 sm:px-3 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
                    >
                      <User className="w-3.5 h-3.5" />
                      <span className="hidden xl:inline">{t.conversation.viewProfile}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setIsExpanded((v) => !v)}
                    aria-label={isExpanded ? t.conversation.collapseChat : t.conversation.expandChat}
                    title={isExpanded ? t.conversation.collapseChat : t.conversation.expandChat}
                    className="hidden lg:inline-flex w-9 h-9 rounded-lg border border-slate-200 dark:border-navy-700 hover:bg-slate-50 dark:hover:bg-navy-800 text-slate-600 dark:text-slate-300 items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    {isExpanded ? (
                      <Minimize2 className="w-4 h-4" />
                    ) : (
                      <Maximize2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </header>

              {/* Messages Stream (independent vertical scroll) */}
              <div
                key={activeConversation.conversationId}
                className="relative flex-1 min-h-0 flex flex-col animate-page-enter"
              >
                <div
                  ref={scrollContainerRef}
                  onScroll={handleScrollStream}
                  className="flex-1 overflow-y-auto px-3 sm:px-6 lg:px-8 py-4 space-y-2.5"
                >
                  {loadingMessages && (
                    <div className="space-y-3 py-4">
                      <div className="h-9 w-48 rounded-2xl rounded-bl-sm bg-slate-200/70 dark:bg-navy-800 animate-skeleton" />
                      <div className="h-9 w-40 rounded-2xl rounded-br-sm bg-[#426BFF]/18 animate-skeleton ml-auto" />
                      <div className="h-9 w-56 rounded-2xl rounded-bl-sm bg-slate-200/70 dark:bg-navy-800 animate-skeleton" />
                    </div>
                  )}

                  {!loadingMessages && hasMoreOlder && (
                    <div className="flex justify-center pb-2">
                      <button
                        type="button"
                        disabled={loadingOlder}
                        onClick={() => void handleLoadOlder()}
                        className="px-3.5 py-1.5 rounded-full border border-slate-200 dark:border-navy-700 bg-white dark:bg-[#111827] hover:bg-slate-50 dark:hover:bg-navy-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        {loadingOlder ? t.conversation.loadingOlder : t.conversation.loadOlder}
                      </button>
                    </div>
                  )}

                  {!loadingMessages && visibleMessages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center gap-4 py-8">
                      <div className="space-y-1">
                        <p className="font-display text-sm font-semibold text-slate-800 dark:text-slate-200">
                          {t.conversation.noMessagesYet}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {t.conversation.startHelloHint}
                        </p>
                      </div>
                    </div>
                  )}

                  {!loadingMessages &&
                    visibleMessages.map((msg) => {
                      const mine = msg.senderId === uid;
                      const isDeleted = Boolean(msg.deletedForEveryone);
                      const menuOpen = openMenuMsgId === msg.messageId;
                      const senderName = mine
                        ? t.conversation.youPrefix
                        : activePartner?.displayName || '...';

                      return (
                        <div
                          key={msg.messageId}
                          className={`group flex items-end gap-1.5 animate-msg-enter relative ${
                            mine ? 'justify-end' : 'justify-start'
                          }`}
                        >
                          {/* Desktop / mobile menu trigger (left side for own messages) */}
                          {mine && (
                            <div
                              className="relative shrink-0 self-center"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                aria-label={t.conversation.messageOptions}
                                onClick={() =>
                                  setOpenMenuMsgId((cur) => (cur === msg.messageId ? null : msg.messageId))
                                }
                                className={`w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-navy-800 transition-opacity cursor-pointer ${
                                  menuOpen
                                    ? 'opacity-100'
                                    : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
                                }`}
                              >
                                <MoreVertical className="w-3.5 h-3.5" />
                              </button>

                              {menuOpen && (
                                <div className="absolute right-0 bottom-8 z-30 min-w-[168px] rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-[#111827] shadow-xl py-1 animate-modal-enter">
                                  {helperPrefs.enabled && !isDeleted && msg.text.trim().length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => openMessageInHelper(msg.text.trim(), 'correct')}
                                      className="w-full px-3 py-2 text-left text-xs text-[#315BDB] dark:text-[#9565F5] hover:bg-[#315BDB]/8 dark:hover:bg-[#713CEB]/12 flex items-center gap-2 cursor-pointer"
                                    >
                                      <Sparkles className="w-3.5 h-3.5" />
                                      <span>{t.helper.analyzeInHelper}</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuMsgId(null);
                                      setPendingDelete({ message: msg, mode: 'me' });
                                    }}
                                    className="w-full px-3 py-2 text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-navy-800 flex items-center gap-2 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 text-slate-400" />
                                    <span>{t.conversation.deleteForMe}</span>
                                  </button>
                                  {!isDeleted && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setOpenMenuMsgId(null);
                                        setPendingDelete({ message: msg, mode: 'everyone' });
                                      }}
                                      className="w-full px-3 py-2 text-left text-xs text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center gap-2 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>{t.conversation.deleteForEveryone}</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          {/* Message Bubble */}
                          <div
                            onClick={(e) => {
                              // Mobile-friendly tap to open options menu without affecting audio player controls
                              const target = e.target as HTMLElement;
                              if (target.closest('button, input, audio')) return;
                              e.stopPropagation();
                              setOpenMenuMsgId((cur) => (cur === msg.messageId ? null : msg.messageId));
                            }}
                            className={`max-w-[84%] sm:max-w-[72%] lg:max-w-[66%] rounded-2xl px-3.5 py-2 space-y-1 transition-colors shadow-xs ${
                              isDeleted
                                ? 'bg-slate-100 dark:bg-navy-850/70 text-slate-500 dark:text-slate-400 border border-slate-200/70 dark:border-navy-700/70 italic shadow-none'
                                : mine
                                  ? 'bg-gradient-to-br from-[#315BDB] to-[#5845E5] text-white rounded-br-sm'
                                  : 'bg-white dark:bg-[#111827] text-slate-900 dark:text-[#F5F6FA] border border-slate-200/80 dark:border-navy-700/80 rounded-bl-sm'
                            }`}
                          >
                            {isDeleted ? (
                              <p className="text-xs flex items-center gap-1.5">
                                <Ban className="w-3.5 h-3.5 shrink-0 opacity-75" />
                                <span>{t.conversation.messageDeletedNotice}</span>
                              </p>
                            ) : (
                              <>
                                {msg.type === 'audio' && msg.audioId && (
                                  <AudioMessagePlayer
                                    audioId={msg.audioId}
                                    durationSec={msg.audioDurationSec}
                                    senderName={senderName}
                                    mine={mine}
                                  />
                                )}
                                {msg.type === 'image' && (
                                  <p className="text-xs italic opacity-75">
                                    {t.conversation.legacyImageRemoved}
                                  </p>
                                )}
                                {msg.text && (
                                  <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                                    {msg.text}
                                  </p>
                                )}
                              </>
                            )}
                            <div
                              className={`flex items-center gap-1 justify-end text-[10px] tabular-nums ${
                                isDeleted
                                  ? 'text-slate-400 dark:text-slate-500 not-italic'
                                  : mine
                                    ? 'text-indigo-100/85'
                                    : 'text-slate-400 dark:text-slate-500'
                              }`}
                            >
                              <span>{formatTimeShort(msg.createdAt)}</span>
                              {mine && !isDeleted && (
                                msg.status === 'read' ? (
                                  <CheckCheck className="w-3.5 h-3.5 text-sky-200" aria-label="Read" />
                                ) : msg.status === 'delivered' ? (
                                  <CheckCheck className="w-3.5 h-3.5" aria-label="Delivered" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" aria-label="Sent" />
                                )
                              )}
                            </div>
                          </div>

                          {/* Menu trigger (right side for received messages — Delete for me only) */}
                          {!mine && (
                            <div
                              className="relative shrink-0 self-center"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                aria-label={t.conversation.messageOptions}
                                onClick={() =>
                                  setOpenMenuMsgId((cur) => (cur === msg.messageId ? null : msg.messageId))
                                }
                                className={`w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-navy-800 transition-opacity cursor-pointer ${
                                  menuOpen
                                    ? 'opacity-100'
                                    : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
                                }`}
                              >
                                <MoreVertical className="w-3.5 h-3.5" />
                              </button>

                              {menuOpen && (
                                <div className="absolute left-0 bottom-8 z-30 min-w-[168px] rounded-xl border border-slate-200 dark:border-navy-700 bg-white dark:bg-[#111827] shadow-xl py-1 animate-modal-enter">
                                  {helperPrefs.enabled && !isDeleted && msg.text.trim().length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => openMessageInHelper(msg.text.trim(), 'translate')}
                                      className="w-full px-3 py-2 text-left text-xs text-[#315BDB] dark:text-[#9565F5] hover:bg-[#315BDB]/8 dark:hover:bg-[#713CEB]/12 flex items-center gap-2 cursor-pointer"
                                    >
                                      <Sparkles className="w-3.5 h-3.5" />
                                      <span>{t.helper.analyzeInHelper}</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenuMsgId(null);
                                      setPendingDelete({ message: msg, mode: 'me' });
                                    }}
                                    className="w-full px-3 py-2 text-left text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-navy-800 flex items-center gap-2 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 text-slate-400" />
                                    <span>{t.conversation.deleteForMe}</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}

                  <div ref={messagesEndRef} />
                </div>

                {hasNewBelow && (
                  <button
                    type="button"
                    onClick={scrollToLatest}
                    className="zunora-btn-primary absolute bottom-3 left-1/2 -translate-x-1/2 px-3.5 py-1.5 rounded-full text-white text-xs font-medium shadow-lg inline-flex items-center gap-1.5 animate-msg-enter cursor-pointer"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                    <span>{t.conversation.newMessagesPill}</span>
                  </button>
                )}
              </div>

              {/* Quick Replies Strip */}
              {!isActiveBlocked && (
                <div className="px-3 sm:px-5 pt-2 pb-1 flex items-center gap-1.5 overflow-x-auto bg-white dark:bg-[#0C1222] border-t border-slate-100 dark:border-navy-800 shrink-0">
                  {t.conversation.quickReplies.map((reply) => (
                    <button
                      key={reply}
                      type="button"
                      onClick={() => void handleSendText(reply)}
                      className="px-2.5 py-1 rounded-full border border-slate-200 dark:border-navy-700 hover:border-[#426BFF]/60 dark:hover:border-[#9565F5]/60 bg-slate-50 dark:bg-[#090D18] text-[11px] text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      {reply}
                    </button>
                  ))}
                </div>
              )}

              {/* Emoji Picker Popover */}
              {emojiOpen && !isActiveBlocked && (
                <div className="px-3 sm:px-5 py-2 bg-white dark:bg-[#0C1222] border-t border-slate-100 dark:border-navy-800 flex flex-wrap gap-1.5 animate-msg-enter shrink-0">
                  {QUICK_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setDraft((prev) => `${prev}${emoji}`)}
                      className="w-9 h-9 rounded-lg hover:bg-slate-100 dark:hover:bg-navy-800 text-lg flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}

              {/* Fixed Bottom Composer */}
              <div className="p-3 sm:px-5 bg-white dark:bg-[#0C1222] pb-[calc(0.75rem+env(safe-area-inset-bottom))] shrink-0">
                {isActiveBlocked ? (
                  <p className="text-xs text-center text-red-600 dark:text-red-400 py-2">
                    {t.conversation.blockedNotice}
                  </p>
                ) : recordingAudio ? (
                  <VoiceRecorderBar
                    onSend={handleSendAudio}
                    onCancel={() => setRecordingAudio(false)}
                    onError={(message) => setToast({ type: 'error', text: message })}
                  />
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleSendText();
                    }}
                    className="flex items-center gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => setEmojiOpen((v) => !v)}
                      aria-label="Emoji"
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                        emojiOpen
                          ? 'bg-[#315BDB]/12 text-[#315BDB] dark:text-[#9565F5]'
                          : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800'
                      }`}
                    >
                      <Smile className="w-5 h-5" />
                    </button>

                    <input
                      type="text"
                      maxLength={FIELD_LIMITS.messageMax}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={t.conversation.inputPlaceholder}
                      className="flex-1 h-10 px-4 rounded-full bg-slate-100 dark:bg-[#090D18] border border-transparent focus:border-[#426BFF] dark:focus:border-[#9565F5] text-sm text-slate-900 dark:text-[#F5F6FA] placeholder:text-slate-400 focus:outline-none transition-colors"
                    />

                    <button
                      type="button"
                      onClick={() => {
                        setEmojiOpen(false);
                        setRecordingAudio(true);
                      }}
                      aria-label={t.conversation.recordAudioLabel}
                      title={`${t.conversation.recordAudioLabel} (${t.conversation.maxDurationNote})`}
                      className="w-10 h-10 rounded-full flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-[#315BDB] dark:hover:text-[#9565F5] hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors cursor-pointer shrink-0"
                    >
                      <Mic className="w-5 h-5" />
                    </button>

                    <button
                      type="submit"
                      disabled={sending || !draft.trim()}
                      aria-label={t.conversation.sendLabel}
                      className="zunora-btn-primary w-10 h-10 rounded-full active:scale-95 disabled:opacity-40 text-white flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Helper Side Panel (Over right edge on desktop / Fullscreen overlay on mobile) */}
        {activeConversation && (
          <HelperPanel
            open={helperOpen}
            onClose={() => setHelperOpen(false)}
            preferences={helperPrefs}
            onUpdatePreferences={updateHelperPrefs}
            userCefr={profile?.englishLevel ?? 'A2'}
            composerDraft={draft}
            recentContext={helperContext}
            seedRequest={helperSeed}
            onInsertText={(text) => {
              setDraft(text);
              setToast({ type: 'success', text: t.helper.insertedToast });
            }}
          />
        )}
      </section>

      <UserProfileModal
        profile={profileModalOpen ? activePartner : null}
        currentUid={uid}
        incomingReq={activeRel.incomingReq}
        outgoingReq={activeRel.outgoingReq}
        isFriend={activeRel.isFriend}
        isBlocked={isActiveBlocked}
        onClose={() => setProfileModalOpen(false)}
        onStartChat={() => setProfileModalOpen(false)}
        onSendRequest={(toUid) => {
          void sendFriendRequest(uid, toUid).then(() => {
            setToast({ type: 'success', text: t.discover.requestSentToast });
          });
        }}
        onAcceptRequest={(id) => {
          void respondToFriendRequest(id, 'accepted').then(() => {
            setToast({ type: 'success', text: t.discover.requestAcceptedToast });
          });
        }}
        onDeclineRequest={(id) => void respondToFriendRequest(id, 'declined')}
        onRemoveOrCancel={(id) => void deleteFriendRequest(id)}
        onToggleBlock={(target, blocked) => {
          if (blocked) {
            void unblockUser(uid, target);
          } else {
            void blockUser(uid, target).then(() => {
              setToast({ type: 'success', text: t.discover.blockedToast });
              setProfileModalOpen(false);
            });
          }
        }}
      />

      <ConfirmDeleteModal
        mode={pendingDelete?.mode ?? null}
        deleting={deletingMsg}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => !deletingMsg && setPendingDelete(null)}
      />

      <Toast
        message={toast?.text ?? null}
        type={toast?.type ?? 'success'}
        onDismiss={() => setToast(null)}
      />
    </div>
  );
}
