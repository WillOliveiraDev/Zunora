import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  QueryDocumentSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ChatMessage,
  Conversation,
  FIELD_LIMITS,
  FriendRequest,
  PublicProfile,
  UserBlock,
} from '../types/user.ts';
import { makeConversationId, makePairId, makeSortedPairId } from '../utils/countries.ts';
import { db } from './config.ts';
import { handleFirestoreError, OperationType } from './errors.ts';
import { fetchPublicProfileById } from './profileService.ts';

const chatAudioCache = new Map<string, string>();

export type SocialErrorCode =
  | 'self_action'
  | 'already_pending'
  | 'already_friends'
  | 'permission_denied'
  | 'unknown';

export function classifySocialError(error: unknown): SocialErrorCode {
  const raw = error instanceof Error ? error.message : String(error);
  const lower = raw.toLowerCase();
  if (lower.includes('social:self_action') || lower.includes('yourself')) return 'self_action';
  if (lower.includes('social:already_pending')) return 'already_pending';
  if (lower.includes('social:already_friends')) return 'already_friends';
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return 'permission_denied';
  }
  return 'unknown';
}

// ---------------- Friend Requests ----------------

export function subscribeToFriendRequests(
  uid: string,
  onData: (incoming: FriendRequest[], outgoing: FriendRequest[]) => void,
): () => void {
  const incomingQ = query(
    collection(db, 'friendRequests'),
    where('toUid', '==', uid),
    limit(50),
  );
  const outgoingQ = query(
    collection(db, 'friendRequests'),
    where('fromUid', '==', uid),
    limit(50),
  );

  let latestIn: FriendRequest[] = [];
  let latestOut: FriendRequest[] = [];

  const unsubIn = onSnapshot(
    incomingQ,
    (snap) => {
      latestIn = snap.docs.map((d) => d.data() as FriendRequest);
      onData(latestIn, latestOut);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'friendRequests');
    },
  );

  const unsubOut = onSnapshot(
    outgoingQ,
    (snap) => {
      latestOut = snap.docs.map((d) => d.data() as FriendRequest);
      onData(latestIn, latestOut);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'friendRequests');
    },
  );

  return () => {
    unsubIn();
    unsubOut();
  };
}

export async function sendFriendRequest(fromUid: string, toUid: string): Promise<void> {
  if (!fromUid || !toUid || fromUid === toUid) {
    throw new Error('social:self_action');
  }
  const requestId = makeSortedPairId(fromUid, toUid);
  const reqRef = doc(db, 'friendRequests', requestId);
  try {
    await runTransaction(db, async (tx) => {
      const existingSnap = await tx.get(reqRef);
      if (existingSnap.exists()) {
        const existingData = existingSnap.data() as FriendRequest;
        if (existingData.status === 'pending') {
          throw new Error('social:already_pending');
        }
        if (existingData.status === 'accepted') {
          throw new Error('social:already_friends');
        }
        tx.update(reqRef, {
          fromUid,
          toUid,
          status: 'pending',
          updatedAt: serverTimestamp(),
        });
        return;
      }
      tx.set(reqRef, {
        requestId,
        fromUid,
        toUid,
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    const code = classifySocialError(error);
    if (code === 'already_pending' || code === 'already_friends' || code === 'self_action') {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, `friendRequests/${requestId}`);
  }
}

export async function respondToFriendRequest(
  requestId: string,
  status: 'accepted' | 'declined',
): Promise<void> {
  try {
    await updateDoc(doc(db, 'friendRequests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `friendRequests/${requestId}`);
  }
}

export async function deleteFriendRequest(requestId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'friendRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `friendRequests/${requestId}`);
  }
}

// ---------------- Accepted Friends Count & Paginated List ----------------

const PROFILE_CACHE_TTL_MS = 60_000;
const friendProfileCache = new Map<string, { profile: PublicProfile; cachedAt: number }>();

async function getCachedPublicProfile(uid: string): Promise<PublicProfile | null> {
  const hit = friendProfileCache.get(uid);
  if (hit && Date.now() - hit.cachedAt < PROFILE_CACHE_TTL_MS) {
    return hit.profile;
  }
  try {
    const profile = await fetchPublicProfileById(uid);
    if (profile) {
      friendProfileCache.set(uid, { profile, cachedAt: Date.now() });
    }
    return profile;
  } catch {
    return null;
  }
}

/**
 * Computes exact accepted friends count for any user without duplicating pairs.
 * Each pair (A, B) has at most one document in `friendRequests` with sortedPairId
 * and `fromUid != toUid`, so `fromUid == targetUid` and `toUid == targetUid` are disjoint.
 */
export async function getAcceptedFriendsCount(targetUid: string): Promise<number> {
  if (!targetUid) return 0;
  try {
    const fromQ = query(
      collection(db, 'friendRequests'),
      where('status', '==', 'accepted'),
      where('fromUid', '==', targetUid),
    );
    const toQ = query(
      collection(db, 'friendRequests'),
      where('status', '==', 'accepted'),
      where('toUid', '==', targetUid),
    );
    const [fromSnap, toSnap] = await Promise.all([
      getCountFromServer(fromQ),
      getCountFromServer(toQ),
    ]);
    return fromSnap.data().count + toSnap.data().count;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'friendRequests');
  }
}

export interface FriendsPageCursor {
  fromCursor: QueryDocumentSnapshot | null;
  fromDone: boolean;
  toCursor: QueryDocumentSnapshot | null;
  toDone: boolean;
}

export const INITIAL_FRIENDS_CURSOR: FriendsPageCursor = {
  fromCursor: null,
  fromDone: false,
  toCursor: null,
  toDone: false,
};

export async function fetchAcceptedFriendsPage(
  targetUid: string,
  cursor: FriendsPageCursor = INITIAL_FRIENDS_CURSOR,
  pageSize = 20,
  existingIds: Set<string> = new Set(),
): Promise<{
  friends: PublicProfile[];
  nextCursor: FriendsPageCursor;
  hasMore: boolean;
}> {
  if (!targetUid) {
    return {
      friends: [],
      nextCursor: { fromCursor: null, fromDone: true, toCursor: null, toDone: true },
      hasMore: false,
    };
  }

  try {
    const perBranchLimit = Math.max(10, Math.ceil(pageSize / 2) + 2);

    const fromPromise = cursor.fromDone
      ? Promise.resolve(null)
      : getDocs(
          cursor.fromCursor
            ? query(
                collection(db, 'friendRequests'),
                where('status', '==', 'accepted'),
                where('fromUid', '==', targetUid),
                startAfter(cursor.fromCursor),
                limit(perBranchLimit),
              )
            : query(
                collection(db, 'friendRequests'),
                where('status', '==', 'accepted'),
                where('fromUid', '==', targetUid),
                limit(perBranchLimit),
              ),
        );

    const toPromise = cursor.toDone
      ? Promise.resolve(null)
      : getDocs(
          cursor.toCursor
            ? query(
                collection(db, 'friendRequests'),
                where('status', '==', 'accepted'),
                where('toUid', '==', targetUid),
                startAfter(cursor.toCursor),
                limit(perBranchLimit),
              )
            : query(
                collection(db, 'friendRequests'),
                where('status', '==', 'accepted'),
                where('toUid', '==', targetUid),
                limit(perBranchLimit),
              ),
        );

    const [fromSnap, toSnap] = await Promise.all([fromPromise, toPromise]);

    const friendUids: string[] = [];
    const seen = new Set<string>(existingIds);

    if (fromSnap) {
      for (const d of fromSnap.docs) {
        const data = d.data() as FriendRequest;
        if (data.status === 'accepted' && data.toUid && data.toUid !== targetUid && !seen.has(data.toUid)) {
          seen.add(data.toUid);
          friendUids.push(data.toUid);
        }
      }
    }

    if (toSnap) {
      for (const d of toSnap.docs) {
        const data = d.data() as FriendRequest;
        if (data.status === 'accepted' && data.fromUid && data.fromUid !== targetUid && !seen.has(data.fromUid)) {
          seen.add(data.fromUid);
          friendUids.push(data.fromUid);
        }
      }
    }

    const fromDone = cursor.fromDone || !fromSnap || fromSnap.docs.length < perBranchLimit;
    const toDone = cursor.toDone || !toSnap || toSnap.docs.length < perBranchLimit;

    const nextCursor: FriendsPageCursor = {
      fromCursor: fromSnap && fromSnap.docs.length > 0 ? fromSnap.docs[fromSnap.docs.length - 1] : cursor.fromCursor,
      fromDone,
      toCursor: toSnap && toSnap.docs.length > 0 ? toSnap.docs[toSnap.docs.length - 1] : cursor.toCursor,
      toDone,
    };

    const profiles = await Promise.all(friendUids.map((id) => getCachedPublicProfile(id)));
    const validProfiles = profiles.filter((p): p is PublicProfile => Boolean(p));

    return {
      friends: validProfiles,
      nextCursor,
      hasMore: !fromDone || !toDone,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'friendRequests');
  }
}

// ---------------- Blocks ----------------

export function subscribeToBlocks(
  uid: string,
  onData: (blocks: UserBlock[]) => void,
): () => void {
  const q = query(
    collection(db, 'userBlocks'),
    where('blockerId', '==', uid),
    limit(50),
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => d.data() as UserBlock));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'userBlocks');
    },
  );
}

export async function blockUser(blockerId: string, blockedId: string): Promise<void> {
  const blockId = makePairId(blockerId, blockedId);
  try {
    await setDoc(doc(db, 'userBlocks', blockId), {
      blockId,
      blockerId,
      blockedId,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `userBlocks/${blockId}`);
  }
}

export async function unblockUser(blockerId: string, blockedId: string): Promise<void> {
  const blockId = makePairId(blockerId, blockedId);
  try {
    await deleteDoc(doc(db, 'userBlocks', blockId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `userBlocks/${blockId}`);
  }
}

// ---------------- Conversations ----------------

export function subscribeToConversations(
  uid: string,
  onData: (conversations: Conversation[]) => void,
): () => void {
  const q = query(
    collection(db, 'conversations'),
    where('participantIds', 'array-contains', uid),
    limit(50),
  );

  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as Conversation);
      list.sort((a, b) => {
        const aMs = a.lastMessageAt?.toMillis?.() ?? a.updatedAt?.toMillis?.() ?? 0;
        const bMs = b.lastMessageAt?.toMillis?.() ?? b.updatedAt?.toMillis?.() ?? 0;
        return bMs - aMs;
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'conversations');
    },
  );
}

export async function getOrCreateConversation(
  myUid: string,
  partnerUid: string,
): Promise<Conversation> {
  if (!myUid || !partnerUid || myUid === partnerUid) {
    throw new Error('social:self_action');
  }
  const conversationId = makeConversationId(myUid, partnerUid);
  const convRef = doc(db, 'conversations', conversationId);

  try {
    return await runTransaction(db, async (tx) => {
      const snap = await tx.get(convRef);
      if (snap.exists()) {
        return snap.data() as Conversation;
      }

      const userOneId = myUid < partnerUid ? myUid : partnerUid;
      const userTwoId = myUid < partnerUid ? partnerUid : myUid;

      const payload = {
        conversationId,
        participantIds: [userOneId, userTwoId],
        userOneId,
        userTwoId,
        lastMessageText: '',
        lastMessageSenderId: '',
        lastMessageType: 'none' as const,
        lastMessageAt: serverTimestamp(),
        userOneUnread: 0,
        userTwoUnread: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      tx.set(convRef, payload);

      return {
        ...payload,
        lastMessageAt: null,
        createdAt: null,
        updatedAt: null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `conversations/${conversationId}`);
  }
}

export const MESSAGES_PAGE_SIZE = 40;

export function subscribeToMessages(
  conversationId: string,
  onData: (
    messages: ChatMessage[],
    meta: { oldestDoc: QueryDocumentSnapshot | null; hasMore: boolean },
  ) => void,
): () => void {
  const q = query(
    collection(db, 'conversations', conversationId, 'messages'),
    orderBy('createdAt', 'desc'),
    limit(MESSAGES_PAGE_SIZE),
  );

  return onSnapshot(
    q,
    (snap) => {
      const oldestDoc = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
      const list = snap.docs.map((d) => d.data() as ChatMessage).reverse();
      onData(list, {
        oldestDoc,
        hasMore: snap.docs.length === MESSAGES_PAGE_SIZE,
      });
    },
    (error) => {
      handleFirestoreError(
        error,
        OperationType.LIST,
        `conversations/${conversationId}/messages`,
      );
    },
  );
}

export async function loadOlderMessages(
  conversationId: string,
  cursorDoc: QueryDocumentSnapshot,
  pageSize = 30,
): Promise<{
  messages: ChatMessage[];
  oldestDoc: QueryDocumentSnapshot | null;
  hasMore: boolean;
}> {
  try {
    const q = query(
      collection(db, 'conversations', conversationId, 'messages'),
      orderBy('createdAt', 'desc'),
      startAfter(cursorDoc),
      limit(pageSize),
    );
    const snap = await getDocs(q);
    const oldestDoc = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
    const messages = snap.docs.map((d) => d.data() as ChatMessage).reverse();
    return {
      messages,
      oldestDoc,
      hasMore: snap.docs.length === pageSize,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.LIST,
      `conversations/${conversationId}/messages`,
    );
  }
}

export async function sendTextMessage(params: {
  conversation: Conversation;
  senderId: string;
  text: string;
}): Promise<void> {
  const trimmed = params.text.trim().slice(0, FIELD_LIMITS.messageMax);
  if (!trimmed) return;

  const { conversation, senderId } = params;
  const messageId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const msgRef = doc(db, 'conversations', conversation.conversationId, 'messages', messageId);
  const convRef = doc(db, 'conversations', conversation.conversationId);

  const isSenderOne = senderId === conversation.userOneId;
  const convUpdate = isSenderOne
    ? {
        lastMessageText: trimmed.slice(0, 280),
        lastMessageSenderId: senderId,
        lastMessageType: 'text',
        lastMessageAt: serverTimestamp(),
        userTwoUnread: increment(1),
        updatedAt: serverTimestamp(),
      }
    : {
        lastMessageText: trimmed.slice(0, 280),
        lastMessageSenderId: senderId,
        lastMessageType: 'text',
        lastMessageAt: serverTimestamp(),
        userOneUnread: increment(1),
        updatedAt: serverTimestamp(),
      };

  try {
    const batch = writeBatch(db);
    batch.set(msgRef, {
      messageId,
      conversationId: conversation.conversationId,
      senderId,
      type: 'text',
      text: trimmed,
      status: 'sent',
      createdAt: serverTimestamp(),
    });
    batch.update(convRef, convUpdate);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `conversations/${conversation.conversationId}/messages/${messageId}`,
    );
  }
}

export async function sendAudioMessage(params: {
  conversation: Conversation;
  senderId: string;
  dataUrl: string;
  mimeType: string;
  durationSec: number;
}): Promise<void> {
  const { conversation, senderId, dataUrl, mimeType, durationSec } = params;
  if (dataUrl.length > FIELD_LIMITS.chatAudioDataUrlMax) {
    throw new Error('audio:too_large');
  }
  const safeDuration = Math.max(0, Math.min(FIELD_LIMITS.audioMaxDurationSec, Math.round(durationSec)));

  const audioId = `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const messageId = `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const audioRef = doc(db, 'chatAudios', audioId);
  const msgRef = doc(db, 'conversations', conversation.conversationId, 'messages', messageId);
  const convRef = doc(db, 'conversations', conversation.conversationId);

  const isSenderOne = senderId === conversation.userOneId;
  const convUpdate = isSenderOne
    ? {
        lastMessageText: '',
        lastMessageSenderId: senderId,
        lastMessageType: 'audio',
        lastMessageAt: serverTimestamp(),
        userTwoUnread: increment(1),
        updatedAt: serverTimestamp(),
      }
    : {
        lastMessageText: '',
        lastMessageSenderId: senderId,
        lastMessageType: 'audio',
        lastMessageAt: serverTimestamp(),
        userOneUnread: increment(1),
        updatedAt: serverTimestamp(),
      };

  try {
    const batch = writeBatch(db);
    batch.set(audioRef, {
      audioId,
      conversationId: conversation.conversationId,
      senderId,
      mimeType,
      durationSec: safeDuration,
      dataUrl,
      createdAt: serverTimestamp(),
    });
    batch.set(msgRef, {
      messageId,
      conversationId: conversation.conversationId,
      senderId,
      type: 'audio',
      text: '',
      audioId,
      audioDurationSec: safeDuration,
      status: 'sent',
      createdAt: serverTimestamp(),
    });
    batch.update(convRef, convUpdate);
    await batch.commit();
    chatAudioCache.set(audioId, dataUrl);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `chatAudios/${audioId}`);
  }
}

export async function fetchChatAudio(audioId: string): Promise<string | null> {
  if (!audioId) return null;
  if (chatAudioCache.has(audioId)) {
    return chatAudioCache.get(audioId) || null;
  }
  try {
    const snap = await getDoc(doc(db, 'chatAudios', audioId));
    if (!snap.exists()) return null;
    const data = snap.data() as { dataUrl?: string };
    if (data.dataUrl) {
      chatAudioCache.set(audioId, data.dataUrl);
      return data.dataUrl;
    }
    return null;
  } catch {
    return null;
  }
}

export async function deleteMessageForMe(
  conversationId: string,
  messageId: string,
  userId: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'conversations', conversationId, 'messages', messageId), {
      deletedFor: arrayUnion(userId),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `conversations/${conversationId}/messages/${messageId}`,
    );
  }
}

export async function deleteMessageForEveryone(params: {
  conversation: Conversation;
  message: ChatMessage;
  senderId: string;
  isLatest: boolean;
}): Promise<void> {
  const { conversation, message, senderId, isLatest } = params;
  if (message.senderId !== senderId) {
    throw new Error('social:permission_denied');
  }

  const msgRef = doc(db, 'conversations', conversation.conversationId, 'messages', message.messageId);
  const convRef = doc(db, 'conversations', conversation.conversationId);

  const wipePayload: Record<string, unknown> = {
    text: '',
    deletedForEveryone: true,
    deletedAt: serverTimestamp(),
  };

  if (message.audioId) {
    wipePayload.audioId = '';
    wipePayload.audioDurationSec = 0;
  }
  if ('imageId' in message) {
    wipePayload.imageId = '';
  }

  try {
    const batch = writeBatch(db);
    batch.update(msgRef, wipePayload);

    if (message.audioId) {
      batch.delete(doc(db, 'chatAudios', message.audioId));
    }

    if (isLatest && conversation.lastMessageSenderId === senderId) {
      batch.update(convRef, {
        lastMessageText: '',
        lastMessageType: 'deleted',
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    if (message.audioId) {
      chatAudioCache.delete(message.audioId);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.DELETE,
      `conversations/${conversation.conversationId}/messages/${message.messageId}`,
    );
  }
}

export async function markConversationRead(
  conversation: Conversation,
  readerUid: string,
): Promise<void> {
  const isOne = readerUid === conversation.userOneId;
  const unread = isOne ? conversation.userOneUnread : conversation.userTwoUnread;
  if (unread === 0) return;

  try {
    await updateDoc(doc(db, 'conversations', conversation.conversationId), {
      ...(isOne ? { userOneUnread: 0 } : { userTwoUnread: 0 }),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal
  }
}

export async function markMessagesRead(
  conversationId: string,
  messages: ChatMessage[],
  readerUid: string,
): Promise<void> {
  const toUpdate = messages
    .filter((m) => m.senderId !== readerUid && m.status !== 'read')
    .slice(-25);

  if (toUpdate.length === 0) return;

  try {
    const batch = writeBatch(db);
    for (const msg of toUpdate) {
      batch.update(doc(db, 'conversations', conversationId, 'messages', msg.messageId), {
        status: 'read',
        readAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch {
    // Non-fatal
  }
}
