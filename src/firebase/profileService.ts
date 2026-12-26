import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AvailabilityStatus,
  CefrLevel,
  CEFR_LEVELS,
  FIELD_LIMITS,
  InterfaceLanguage,
  MessagePrivacy,
  ProfileFormInput,
  PublicProfile,
  ThemePreference,
  UserAccount,
} from '../types/user.ts';
import { db } from './config.ts';
import { handleFirestoreError, OperationType } from './errors.ts';
import { validateUsername } from '../utils/username.ts';

const VALID_LEVELS = new Set<CefrLevel>(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
const VALID_AVAILABILITY = new Set<AvailabilityStatus>(['open', 'busy', 'away']);

// In-memory avatar cache keyed by `${uid}:${avatarUpdatedAt}`
const avatarCache = new Map<string, string>();

function sanitizeString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function sanitizePhotoUrl(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('https://') && trimmed.length <= FIELD_LIMITS.photoUrlMax) {
    return trimmed;
  }
  return '';
}

function sanitizeInterests(interests: string[]): string[] {
  const unique = new Set<string>();
  for (const item of interests) {
    const clean = item.trim().slice(0, FIELD_LIMITS.interestItemMax);
    if (clean.length > 0) unique.add(clean);
    if (unique.size >= FIELD_LIMITS.interestsMaxCount) break;
  }
  return Array.from(unique);
}

export function validateProfileInput(input: ProfileFormInput): {
  valid: boolean;
  error?: 'displayName';
  sanitized: ProfileFormInput;
} {
  const sanitized: ProfileFormInput = {
    displayName: sanitizeString(input.displayName, FIELD_LIMITS.displayNameMax),
    photoURL: sanitizePhotoUrl(input.photoURL),
    country: sanitizeString(input.country, FIELD_LIMITS.countryMax),
    nativeLanguage: sanitizeString(input.nativeLanguage, FIELD_LIMITS.nativeLanguageMax),
    englishLevel: VALID_LEVELS.has(input.englishLevel) ? input.englishLevel : 'A1',
    interests: sanitizeInterests(input.interests),
    bio: sanitizeString(input.bio, FIELD_LIMITS.bioMax),
    learningGoals: sanitizeString(input.learningGoals, FIELD_LIMITS.learningGoalsMax),
    patientConversations: Boolean(input.patientConversations),
    availability: VALID_AVAILABILITY.has(input.availability) ? input.availability : 'open',
  };

  if (sanitized.displayName.length < FIELD_LIMITS.displayNameMin) {
    return { valid: false, error: 'displayName', sanitized };
  }

  return { valid: true, sanitized };
}

export async function fetchUserData(uid: string): Promise<{
  profile: PublicProfile | null;
  account: UserAccount | null;
}> {
  let profile: PublicProfile | null = null;
  let account: UserAccount | null = null;

  try {
    const profileSnap = await getDoc(doc(db, 'publicProfiles', uid));
    if (profileSnap.exists()) {
      profile = profileSnap.data() as PublicProfile;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `publicProfiles/${uid}`);
  }

  try {
    const accountSnap = await getDoc(doc(db, 'userAccounts', uid));
    if (accountSnap.exists()) {
      account = accountSnap.data() as UserAccount;
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `userAccounts/${uid}`);
  }

  return { profile, account };
}

export async function createInitialUserPair(params: {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  interfaceLanguage: InterfaceLanguage;
  themePreference: ThemePreference;
}): Promise<{ profile: PublicProfile; account: UserAccount }> {
  const safeName = sanitizeString(
    params.displayName || params.email.split('@')[0] || 'Learner',
    FIELD_LIMITS.displayNameMax,
  );
  const finalName =
    safeName.length >= FIELD_LIMITS.displayNameMin ? safeName : 'Learner';
  const safePhoto = sanitizePhotoUrl(params.photoURL);

  const profileRef = doc(db, 'publicProfiles', params.uid);
  const accountRef = doc(db, 'userAccounts', params.uid);

  const profileData = {
    userId: params.uid,
    displayName: finalName,
    photoURL: safePhoto,
    hasCustomAvatar: false,
    avatarUpdatedAt: 0,
    country: '',
    nativeLanguage:
      params.interfaceLanguage === 'pt'
        ? 'pt-BR'
        : params.interfaceLanguage === 'es'
          ? 'es'
          : 'en',
    englishLevel: 'A1' as CefrLevel,
    interests: [] as string[],
    bio: '',
    learningGoals: '',
    patientConversations: true,
    availability: 'open' as AvailabilityStatus,
    messagePrivacy: 'everyone' as MessagePrivacy,
    showOnlineStatus: true,
    onboardingCompleted: false,
    lastSeenAt: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const accountData = {
    userId: params.uid,
    email: params.email,
    interfaceLanguage: params.interfaceLanguage,
    themePreference: params.themePreference,
    readingArticlesRead: 0,
    readingMinutesTotal: 0,
    savedWordsCount: 0,
    conversationsStarted: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(profileRef, profileData);
    batch.set(accountRef, accountData);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `publicProfiles/${params.uid}`);
  }

  return {
    profile: { ...profileData, lastSeenAt: null, createdAt: null, updatedAt: null },
    account: { ...accountData, createdAt: null, updatedAt: null },
  };
}

export async function savePublicProfile(
  uid: string,
  input: ProfileFormInput,
  onboardingCompleted = true,
): Promise<PublicProfile> {
  const { valid, error, sanitized } = validateProfileInput(input);
  if (!valid) {
    throw new Error(error || 'Invalid profile input');
  }

  const profileRef = doc(db, 'publicProfiles', uid);
  const updatePayload = {
    displayName: sanitized.displayName,
    photoURL: sanitized.photoURL ?? '',
    country: sanitized.country,
    nativeLanguage: sanitized.nativeLanguage,
    englishLevel: sanitized.englishLevel,
    interests: sanitized.interests,
    bio: sanitized.bio,
    learningGoals: sanitized.learningGoals,
    patientConversations: sanitized.patientConversations,
    availability: sanitized.availability,
    onboardingCompleted,
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(profileRef, updatePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `publicProfiles/${uid}`);
  }

  return {
    userId: uid,
    ...sanitized,
    onboardingCompleted,
  };
}

export async function updateAccountPreferences(
  uid: string,
  prefs: {
    interfaceLanguage?: InterfaceLanguage;
    themePreference?: ThemePreference;
  },
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (prefs.interfaceLanguage) payload.interfaceLanguage = prefs.interfaceLanguage;
  if (prefs.themePreference) payload.themePreference = prefs.themePreference;

  try {
    await updateDoc(doc(db, 'userAccounts', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `userAccounts/${uid}`);
  }
}

export async function syncLinkedEmail(uid: string, email: string): Promise<void> {
  const safeEmail = sanitizeString(email, 180);
  if (safeEmail.length < 3) return;
  try {
    await updateDoc(doc(db, 'userAccounts', uid), {
      email: safeEmail,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `userAccounts/${uid}`);
  }
}

export async function updateNativeLanguage(
  uid: string,
  nativeLanguage: string,
): Promise<void> {
  const safe = sanitizeString(nativeLanguage, FIELD_LIMITS.nativeLanguageMax);
  if (!safe) return;
  try {
    await updateDoc(doc(db, 'publicProfiles', uid), {
      nativeLanguage: safe,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `publicProfiles/${uid}`);
  }
}

export async function updatePrivacyPreferences(
  uid: string,
  prefs: {
    messagePrivacy?: MessagePrivacy;
    showOnlineStatus?: boolean;
  },
): Promise<void> {
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (prefs.messagePrivacy) payload.messagePrivacy = prefs.messagePrivacy;
  if (typeof prefs.showOnlineStatus === 'boolean') {
    payload.showOnlineStatus = prefs.showOnlineStatus;
  }

  try {
    await updateDoc(doc(db, 'publicProfiles', uid), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `publicProfiles/${uid}`);
  }
}

export async function updatePresenceHeartbeat(uid: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'publicProfiles', uid), {
      lastSeenAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking presence update; silently ignore offline blips
  }
}

export async function uploadCustomAvatar(
  uid: string,
  dataUrl: string,
): Promise<number> {
  if (dataUrl.length > FIELD_LIMITS.avatarDataUrlMax) {
    throw new Error('Avatar image too large after compression');
  }
  const version = Date.now();
  try {
    await setDoc(doc(db, 'userAvatars', uid), {
      userId: uid,
      dataUrl,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'publicProfiles', uid), {
      hasCustomAvatar: true,
      avatarUpdatedAt: version,
      updatedAt: serverTimestamp(),
    });
    avatarCache.set(`${uid}:${version}`, dataUrl);
    return version;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `userAvatars/${uid}`);
  }
}

export async function removeCustomAvatar(uid: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'userAvatars', uid));
    await updateDoc(doc(db, 'publicProfiles', uid), {
      hasCustomAvatar: false,
      avatarUpdatedAt: 0,
      updatedAt: serverTimestamp(),
    });
    for (const key of avatarCache.keys()) {
      if (key.startsWith(`${uid}:`)) {
        avatarCache.delete(key);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `userAvatars/${uid}`);
  }
}

export async function fetchUserAvatar(
  uid: string,
  avatarUpdatedAt?: number,
): Promise<string | null> {
  const cacheKey = `${uid}:${avatarUpdatedAt ?? 0}`;
  if (avatarCache.has(cacheKey)) {
    return avatarCache.get(cacheKey) || null;
  }
  try {
    const snap = await getDoc(doc(db, 'userAvatars', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as { dataUrl?: string };
    if (data.dataUrl) {
      avatarCache.set(cacheKey, data.dataUrl);
      return data.dataUrl;
    }
    return null;
  } catch {
    return null;
  }
}

export async function fetchDiscoverProfiles(currentUid: string): Promise<PublicProfile[]> {
  try {
    const q = query(
      collection(db, 'publicProfiles'),
      where('onboardingCompleted', '==', true),
      limit(60),
    );
    const snap = await getDocs(q);
    const results: PublicProfile[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as PublicProfile;
      if (data.userId !== currentUid) {
        results.push(data);
      }
    });
    return results;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'publicProfiles');
  }
}

export async function fetchPublicProfileById(uid: string): Promise<PublicProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'publicProfiles', uid));
    return snap.exists() ? (snap.data() as PublicProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `publicProfiles/${uid}`);
  }
}

export async function checkUsernameAvailability(
  raw: string,
  currentUid?: string,
): Promise<'available' | 'taken' | 'self' | 'invalid'> {
  const check = validateUsername(raw);
  if (!check.valid) return 'invalid';

  try {
    const snap = await getDoc(doc(db, 'usernames', check.normalized));
    if (!snap.exists()) return 'available';
    const data = snap.data() as { userId?: string };
    if (currentUid && data.userId === currentUid) return 'self';
    return 'taken';
  } catch {
    return 'invalid';
  }
}

export async function claimOrChangeUsername(
  uid: string,
  raw: string,
): Promise<{ username: string; usernameLower: string }> {
  const check = validateUsername(raw);
  if (!check.valid) {
    throw new Error(`username_invalid:${check.error || 'chars'}`);
  }
  const nextLower = check.normalized;

  try {
    await runTransaction(db, async (tx) => {
      const profileRef = doc(db, 'publicProfiles', uid);
      const nextClaimRef = doc(db, 'usernames', nextLower);

      const [profileSnap, nextClaimSnap] = await Promise.all([
        tx.get(profileRef),
        tx.get(nextClaimRef),
      ]);

      if (!profileSnap.exists()) {
        throw new Error('profile_missing');
      }

      const profileData = profileSnap.data() as PublicProfile;
      const oldLower = profileData.usernameLower;

      if (nextClaimSnap.exists()) {
        const claimData = nextClaimSnap.data() as { userId?: string };
        if (claimData.userId !== uid) {
          throw new Error('username_taken');
        }
        if (oldLower === nextLower) {
          return;
        }
      }

      if (oldLower && oldLower !== nextLower) {
        const oldClaimRef = doc(db, 'usernames', oldLower);
        tx.delete(oldClaimRef);
      }

      if (!nextClaimSnap.exists()) {
        tx.set(nextClaimRef, {
          usernameLower: nextLower,
          userId: uid,
          createdAt: serverTimestamp(),
        });
      }

      tx.update(profileRef, {
        username: nextLower,
        usernameLower: nextLower,
        updatedAt: serverTimestamp(),
      });
    });

    return { username: nextLower, usernameLower: nextLower };
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message === 'username_taken' || err.message.startsWith('username_invalid:'))
    ) {
      throw err;
    }
    const code = (err as { code?: string })?.code;
    if (code === 'already-exists' || code === 'permission-denied') {
      throw new Error('username_taken');
    }
    handleFirestoreError(err, OperationType.WRITE, `usernames/${nextLower}`);
  }
}

export async function fetchProfileByUsername(raw: string): Promise<PublicProfile | null> {
  const check = validateUsername(raw);
  if (!check.valid) return null;

  try {
    const claimSnap = await getDoc(doc(db, 'usernames', check.normalized));
    if (!claimSnap.exists()) return null;
    const claim = claimSnap.data() as { userId?: string };
    if (!claim.userId) return null;
    return await fetchPublicProfileById(claim.userId);
  } catch {
    return null;
  }
}

export function computeMatchScore(me: PublicProfile, candidate: PublicProfile): number {
  let score = 0;

  // Shared interests (strongest signal)
  const myInterests = new Set(me.interests.map((i) => i.toLowerCase()));
  for (const topic of candidate.interests) {
    if (myInterests.has(topic.toLowerCase())) {
      score += 3;
    }
  }

  // Compatible English level (same or adjacent CEFR band)
  const myIdx = CEFR_LEVELS.indexOf(me.englishLevel);
  const candIdx = CEFR_LEVELS.indexOf(candidate.englishLevel);
  const diff = Math.abs(myIdx - candIdx);
  if (diff === 0) score += 2;
  else if (diff === 1) score += 1;

  // Open availability bonus
  if (candidate.availability === 'open') score += 2;

  // Different country (international exchange)
  if (me.country && candidate.country && me.country !== candidate.country) {
    score += 2;
  }

  // Patient conversations match
  if (me.patientConversations && candidate.patientConversations) {
    score += 1;
  }

  return score;
}
