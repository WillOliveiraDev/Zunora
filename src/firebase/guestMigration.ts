import { collection, getDocs, query, Timestamp, where } from 'firebase/firestore';
import { db } from './config.ts';
import {
  claimOrChangeUsername,
  savePublicProfile,
  updateAccountPreferences,
  uploadCustomAvatar,
} from './profileService.ts';
import {
  saveReadingProgress,
  saveVocabularyItem,
  toggleReadingFavorite,
} from './readingService.ts';
import { FIELD_LIMITS, PublicProfile, UserAccount } from '../types/user.ts';
import { getGuestSnapshot } from '../utils/guestStorage.ts';

export interface GuestMigrationResult {
  ok: boolean;
  errors: string[];
  transferred: {
    profile: boolean;
    avatar: boolean;
    username: boolean;
    usernameTaken: boolean;
    preferences: boolean;
    progressCount: number;
    favoritesCount: number;
    vocabCount: number;
  };
}

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  return 0;
}

/**
 * Transfers compatible local guest data into the newly authenticated Firebase account.
 * NEVER clears localStorage inside this function — caller must check `result.ok === true`
 * before clearing local guest data, guaranteeing zero data loss on partial/network failures.
 */
export async function migrateGuestDataToAccount(params: {
  uid: string;
  existingProfile: PublicProfile;
  existingAccount: UserAccount;
}): Promise<GuestMigrationResult> {
  const { uid, existingProfile, existingAccount } = params;
  const snapshot = getGuestSnapshot();
  const errors: string[] = [];
  const transferred = {
    profile: false,
    avatar: false,
    username: false,
    usernameTaken: false,
    preferences: false,
    progressCount: 0,
    favoritesCount: 0,
    vocabCount: 0,
  };

  const guestProfile = snapshot.profile;

  // 1. Profile fields (non-destructive: never clobber an established registered account)
  if (guestProfile && (guestProfile.hasCustomProfile || guestProfile.bio || guestProfile.interests.length > 0)) {
    const isFreshAccount = !existingProfile.onboardingCompleted;
    const validGuestName =
      guestProfile.displayName.trim().length >= FIELD_LIMITS.displayNameMin
        ? guestProfile.displayName.trim()
        : '';

    const nextDisplayName =
      isFreshAccount && validGuestName ? validGuestName : existingProfile.displayName;
    const nextNativeLanguage =
      isFreshAccount && guestProfile.nativeLanguage
        ? guestProfile.nativeLanguage
        : existingProfile.nativeLanguage;
    const nextEnglishLevel = isFreshAccount
      ? guestProfile.englishLevel
      : existingProfile.englishLevel;
    const nextBio = existingProfile.bio || guestProfile.bio || '';
    const nextInterests =
      existingProfile.interests && existingProfile.interests.length > 0
        ? existingProfile.interests
        : guestProfile.interests;

    const shouldUpdateProfile =
      isFreshAccount ||
      (!existingProfile.bio && Boolean(guestProfile.bio)) ||
      ((!existingProfile.interests || existingProfile.interests.length === 0) &&
        guestProfile.interests.length > 0);

    if (shouldUpdateProfile) {
      try {
        await savePublicProfile(
          uid,
          {
            displayName: nextDisplayName,
            photoURL: existingProfile.photoURL || '',
            country: existingProfile.country || '',
            nativeLanguage: nextNativeLanguage,
            englishLevel: nextEnglishLevel,
            interests: nextInterests,
            bio: nextBio,
            learningGoals: existingProfile.learningGoals || '',
            patientConversations: existingProfile.patientConversations,
            availability: existingProfile.availability,
          },
          existingProfile.onboardingCompleted || (isFreshAccount && Boolean(validGuestName)),
        );
        transferred.profile = true;
      } catch {
        errors.push('profile');
      }
    }
  }

  // 2. Interface language & theme preferences (only on fresh accounts to preserve existing user choices)
  if (guestProfile && !existingProfile.onboardingCompleted) {
    const needsLang = guestProfile.interfaceLanguage !== existingAccount.interfaceLanguage;
    const needsTheme = guestProfile.themePreference !== existingAccount.themePreference;
    if (needsLang || needsTheme) {
      try {
        await updateAccountPreferences(uid, {
          interfaceLanguage: guestProfile.interfaceLanguage,
          themePreference: guestProfile.themePreference,
        });
        transferred.preferences = true;
      } catch {
        errors.push('preferences');
      }
    }
  }

  // 3. Custom local avatar (only if target account has no custom avatar yet)
  if (guestProfile?.avatarDataUrl && !existingProfile.hasCustomAvatar) {
    try {
      await uploadCustomAvatar(uid, guestProfile.avatarDataUrl);
      transferred.avatar = true;
    } catch {
      errors.push('avatar');
    }
  }

  // 4. @username (only if target account has no username yet; skip cleanly if already taken)
  if (guestProfile?.username && !existingProfile.usernameLower) {
    try {
      await claimOrChangeUsername(uid, guestProfile.username);
      transferred.username = true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'username_taken') {
        transferred.usernameTaken = true;
      } else {
        errors.push('username');
      }
    }
  }

  // 5. Reading progress (merge only when missing in Firestore or further/newer locally)
  const localProgressEntries = Object.values(snapshot.progressMap);
  if (localProgressEntries.length > 0) {
    try {
      const existingSnap = await getDocs(
        query(collection(db, 'readingProgress'), where('userId', '==', uid)),
      );
      const remoteMap = new Map<string, { percentComplete: number; lastReadAtMs: number }>();
      existingSnap.forEach((d) => {
        const data = d.data();
        const bookId = String(data.bookId || '');
        if (bookId) {
          remoteMap.set(bookId, {
            percentComplete: Number(data.percentComplete) || 0,
            lastReadAtMs: toMillis(data.lastReadAt),
          });
        }
      });

      for (const item of localProgressEntries) {
        const remote = remoteMap.get(item.bookId);
        const shouldUpload =
          !remote ||
          item.percentComplete > remote.percentComplete ||
          item.lastReadAtMs > remote.lastReadAtMs;
        if (!shouldUpload) continue;
        await saveReadingProgress({
          userId: uid,
          bookId: item.bookId,
          chapterIndex: item.chapterIndex,
          chapterTitle: item.chapterTitle,
          scrollPercent: item.scrollPercent,
          totalChapters: item.totalChapters,
        });
        transferred.progressCount += 1;
      }
    } catch {
      errors.push('progress');
    }
  }

  // 6. Favorite books (idempotent setDoc)
  for (const bookId of snapshot.favoriteIds) {
    try {
      await toggleReadingFavorite(uid, bookId, false);
      transferred.favoritesCount += 1;
    } catch {
      errors.push(`favorite:${bookId}`);
    }
  }

  // 7. Vocabulary items (idempotent setDoc)
  for (const item of snapshot.vocabulary) {
    try {
      await saveVocabularyItem({
        userId: uid,
        word: item.word,
        lemma: item.lemma,
        translation: item.translation,
        targetLanguage: item.targetLanguage,
        partOfSpeech: item.partOfSpeech,
        phonetic: item.phonetic,
        audioUrl: item.audioUrl,
        contextMeaning: item.contextMeaning,
        example: item.example,
        bookId: item.bookId,
        bookTitle: item.bookTitle,
        sentence: item.sentence,
      });
      transferred.vocabCount += 1;
    } catch {
      errors.push(`vocab:${item.normalizedWord}`);
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    transferred,
  };
}
