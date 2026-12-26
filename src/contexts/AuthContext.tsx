import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  linkWithPopup,
  onAuthStateChanged,
  signInAnonymously,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { auth, googleProvider, testConnection } from '../firebase/config.ts';
import { logAuthError, logAuthInfo } from '../firebase/authDiagnostics.ts';
import {
  GuestMigrationResult,
  migrateGuestDataToAccount,
} from '../firebase/guestMigration.ts';
import {
  claimOrChangeUsername,
  createInitialUserPair,
  fetchUserData,
  savePublicProfile,
  syncLinkedEmail,
  updateAccountPreferences,
  updateNativeLanguage,
  updatePresenceHeartbeat,
  updatePrivacyPreferences,
  uploadCustomAvatar,
} from '../firebase/profileService.ts';
import {
  CefrLevel,
  InterfaceLanguage,
  MessagePrivacy,
  ProfileFormInput,
  PublicProfile,
  ThemePreference,
  UserAccount,
} from '../types/user.ts';
import {
  clearGuestData,
  createDefaultGuestProfile,
  getGuestProfile,
  GuestProfile,
  hasGuestDataToMigrate,
  isGuestModeActive,
  saveGuestProfile,
  setGuestModeActive,
} from '../utils/guestStorage.ts';
import { useI18n } from './I18nContext.tsx';
import { useTheme } from './ThemeContext.tsx';

export interface GuestMigrationNotice {
  status: 'migrating' | 'success' | 'partial';
  transferred?: GuestMigrationResult['transferred'];
}

export interface AnonymousProfileInput {
  displayName: string;
  username: string;
  avatarDataUrl: string;
  englishLevel: CefrLevel;
  nativeLanguage: string;
}

interface AuthContextValue {
  user: User | null;
  profile: PublicProfile | null;
  account: UserAccount | null;
  isGuest: boolean;
  guestProfile: GuestProfile | null;
  migrationNotice: GuestMigrationNotice | null;
  usernameTakenNotice: boolean;
  authReady: boolean;
  dataLoading: boolean;
  dataError: string | null;
  signInWithGoogle: () => Promise<void>;
  createAnonymousAccount: (input: AnonymousProfileInput) => Promise<void>;
  linkGuestAccountWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  enterAsGuest: (
    initialProfile?: Partial<Omit<GuestProfile, 'isLocalGuest' | 'createdAtMs'>>,
  ) => void;
  updateGuestProfile: (
    partial: Partial<Omit<GuestProfile, 'isLocalGuest' | 'createdAtMs'>>,
  ) => GuestProfile;
  exitGuestMode: (clearLocalData?: boolean) => void;
  clearMigrationNotice: () => void;
  clearUsernameTakenNotice: () => void;
  retryGuestMigration: () => Promise<void>;
  saveProfile: (input: ProfileFormInput, onboardingCompleted?: boolean) => Promise<void>;
  applyAvatarUpdate: (hasCustomAvatar: boolean, avatarUpdatedAt: number) => void;
  applyUsernameUpdate: (username: string) => void;
  syncLanguagePreference: (lang: InterfaceLanguage) => Promise<void>;
  syncNativeLanguagePreference: (bcp47: string) => Promise<void>;
  syncThemePreference: (theme: ThemePreference) => Promise<void>;
  syncPrivacyPreferences: (prefs: {
    messagePrivacy?: MessagePrivacy;
    showOnlineStatus?: boolean;
  }) => Promise<void>;
  retryLoadUserData: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { language, setLanguage } = useI18n();
  const { theme, setTheme } = useTheme();

  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(() => isGuestModeActive());
  const [guestProfile, setGuestProfile] = useState<GuestProfile | null>(() =>
    isGuestModeActive() ? getGuestProfile() : null,
  );
  const [migrationNotice, setMigrationNotice] = useState<GuestMigrationNotice | null>(null);
  const [usernameTakenNotice, setUsernameTakenNotice] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const migrationInFlightRef = useRef(false);
  const pendingAnonProfileRef = useRef<AnonymousProfileInput | null>(null);

  const runGuestMigrationIfNeeded = useCallback(
    async (
      uid: string,
      loadedProfile: PublicProfile,
      loadedAccount: UserAccount,
    ): Promise<{ profile: PublicProfile; account: UserAccount }> => {
      if (migrationInFlightRef.current || !hasGuestDataToMigrate()) {
        if (isGuestModeActive()) {
          setGuestModeActive(false);
        }
        setIsGuest(false);
        setGuestProfile(null);
        return { profile: loadedProfile, account: loadedAccount };
      }

      migrationInFlightRef.current = true;
      setMigrationNotice({ status: 'migrating' });
      try {
        const result = await migrateGuestDataToAccount({
          uid,
          existingProfile: loadedProfile,
          existingAccount: loadedAccount,
        });

        if (result.ok) {
          clearGuestData();
          setIsGuest(false);
          setGuestProfile(null);
          setMigrationNotice({ status: 'success', transferred: result.transferred });
        } else {
          setGuestModeActive(false);
          setIsGuest(false);
          setGuestProfile(null);
          setMigrationNotice({ status: 'partial', transferred: result.transferred });
        }

        const refreshed = await fetchUserData(uid);
        return {
          profile: refreshed.profile ?? loadedProfile,
          account: refreshed.account ?? loadedAccount,
        };
      } catch {
        setGuestModeActive(false);
        setIsGuest(false);
        setGuestProfile(null);
        setMigrationNotice({ status: 'partial' });
        return { profile: loadedProfile, account: loadedAccount };
      } finally {
        migrationInFlightRef.current = false;
      }
    },
    [],
  );

  const loadOrCreateUserRecords = useCallback(
    async (firebaseUser: User) => {
      setDataLoading(true);
      setDataError(null);
      try {
        const fetched = await fetchUserData(firebaseUser.uid);
        let activeProfile: PublicProfile;
        let activeAccount: UserAccount;
        const pendingAnon = pendingAnonProfileRef.current;

        if (fetched.profile && fetched.account) {
          activeProfile = fetched.profile;
          activeAccount = fetched.account;
        } else {
          const created = await createInitialUserPair({
            uid: firebaseUser.uid,
            email: firebaseUser.isAnonymous ? '' : (firebaseUser.email || ''),
            displayName: pendingAnon?.displayName || firebaseUser.displayName || '',
            photoURL: firebaseUser.photoURL || '',
            interfaceLanguage: language,
            themePreference: theme,
          });
          activeProfile = created.profile;
          activeAccount = created.account;

          if (pendingAnon) {
            pendingAnonProfileRef.current = null;
            const saved = await savePublicProfile(
              firebaseUser.uid,
              {
                displayName: pendingAnon.displayName,
                photoURL: '',
                country: '',
                nativeLanguage: pendingAnon.nativeLanguage,
                englishLevel: pendingAnon.englishLevel,
                interests: [],
                bio: '',
                learningGoals: '',
                patientConversations: true,
                availability: 'open',
              },
              true,
            );
            activeProfile = { ...activeProfile, ...saved };

            if (pendingAnon.avatarDataUrl) {
              try {
                const version = await uploadCustomAvatar(
                  firebaseUser.uid,
                  pendingAnon.avatarDataUrl,
                );
                activeProfile = {
                  ...activeProfile,
                  hasCustomAvatar: true,
                  avatarUpdatedAt: version,
                };
              } catch {
                // Non-blocking: user can still change avatar inside Profile
              }
            }

            if (pendingAnon.username) {
              try {
                const claimed = await claimOrChangeUsername(
                  firebaseUser.uid,
                  pendingAnon.username,
                );
                activeProfile = {
                  ...activeProfile,
                  username: claimed.username,
                  usernameLower: claimed.usernameLower,
                };
              } catch (err) {
                if (err instanceof Error && err.message === 'username_taken') {
                  setUsernameTakenNotice(true);
                }
              }
            }
          }
        }

        // If user had legacy local guest data in this browser, migrate non-destructively
        if (isGuestModeActive() || hasGuestDataToMigrate()) {
          const migrated = await runGuestMigrationIfNeeded(
            firebaseUser.uid,
            activeProfile,
            activeAccount,
          );
          activeProfile = migrated.profile;
          activeAccount = migrated.account;
        } else {
          setIsGuest(false);
          setGuestProfile(null);
        }

        setProfile(activeProfile);
        setAccount(activeAccount);
        setLanguage(activeAccount.interfaceLanguage);
        setTheme(activeAccount.themePreference);
      } catch (err) {
        logAuthError('post_login_profile', err);
        setDataError(err instanceof Error ? err.message : 'Unable to load profile');
      } finally {
        setDataLoading(false);
      }
    },
    [language, runGuestMigrationIfNeeded, setLanguage, setTheme, theme],
  );

  useEffect(() => {
    void testConnection();
    const unsubscribe = onAuthStateChanged(
      auth,
      (firebaseUser) => {
        logAuthInfo('auth_state_changed', {
          hasUser: Boolean(firebaseUser),
          emailVerified: firebaseUser?.emailVerified ?? null,
          providerIds: firebaseUser
            ? firebaseUser.providerData.map((provider) => provider.providerId)
            : [],
        });
        setUser(firebaseUser);
        setAuthReady(true);
        if (!firebaseUser) {
          setProfile(null);
          setAccount(null);
          setDataError(null);
          setDataLoading(false);
          if (isGuestModeActive()) {
            const storedGuest = getGuestProfile();
            setIsGuest(true);
            setGuestProfile(storedGuest);
          } else {
            setIsGuest(false);
            setGuestProfile(null);
          }
        }
      },
      (err) => {
        logAuthError('onAuthStateChanged', err);
        setAuthReady(true);
      },
    );
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || user || !isGuest || !guestProfile) return;
    if (guestProfile.hasCustomProfile) {
      setLanguage(guestProfile.interfaceLanguage);
      setTheme(guestProfile.themePreference);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, isGuest, user]);

  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid || !user) return;
    void loadOrCreateUserRecords(user);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authReady, uid]);

  // Gentle real presence heartbeat while authenticated & tab visible
  const hasProfile = Boolean(profile);
  useEffect(() => {
    if (!authReady || !uid || !hasProfile) return;
    void updatePresenceHeartbeat(uid);

    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void updatePresenceHeartbeat(uid);
      }
    }, 90_000);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void updatePresenceHeartbeat(uid);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [authReady, uid, hasProfile]);

  const signInWithGoogle = useCallback(async () => {
    logAuthInfo('popup_start');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      logAuthInfo('popup_success', {
        emailVerified: result.user.emailVerified,
        providerIds: result.user.providerData.map((provider) => provider.providerId),
      });
    } catch (err) {
      logAuthError('signInWithPopup', err);
      throw err;
    }
  }, []);

  const createAnonymousAccount = useCallback(async (input: AnonymousProfileInput) => {
    logAuthInfo('popup_start', { provider: 'anonymous' });
    pendingAnonProfileRef.current = input;
    try {
      const result = await signInAnonymously(auth);
      logAuthInfo('popup_success', {
        emailVerified: result.user.emailVerified,
        providerIds: ['anonymous'],
      });
    } catch (err) {
      pendingAnonProfileRef.current = null;
      logAuthError('signInAnonymously', err);
      throw err;
    }
  }, []);

  const linkGuestAccountWithGoogle = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return;
    if (!current.isAnonymous) return;
    logAuthInfo('popup_start', { provider: 'link_google' });
    try {
      const result = await linkWithPopup(current, googleProvider);
      const email = result.user.email || '';
      if (email) {
        try {
          await syncLinkedEmail(result.user.uid, email);
        } catch {
          // Non-fatal: Firebase Auth link already succeeded
        }
      }
      setUser({ ...result.user } as User);
      setAccount((prev) => (prev ? { ...prev, email: email || prev.email } : prev));
      logAuthInfo('popup_success', {
        emailVerified: result.user.emailVerified,
        providerIds: result.user.providerData.map((provider) => provider.providerId),
      });
    } catch (err) {
      logAuthError('linkWithPopup', err);
      throw err;
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setMigrationNotice(null);
    setUsernameTakenNotice(false);
    await signOut(auth);
  }, []);

  const enterAsGuest = useCallback(
    (initialProfile?: Partial<Omit<GuestProfile, 'isLocalGuest' | 'createdAtMs'>>) => {
      const existing = getGuestProfile();
      const base = existing ?? createDefaultGuestProfile(language, theme);
      const saved = initialProfile
        ? saveGuestProfile(
            {
              ...base,
              ...initialProfile,
              interfaceLanguage: initialProfile.interfaceLanguage ?? base.interfaceLanguage,
              themePreference: initialProfile.themePreference ?? base.themePreference,
            },
            language,
            theme,
          )
        : saveGuestProfile(base, language, theme);

      setGuestModeActive(true);
      setGuestProfile(saved);
      setIsGuest(true);
    },
    [language, theme],
  );

  const updateGuestProfile = useCallback(
    (partial: Partial<Omit<GuestProfile, 'isLocalGuest' | 'createdAtMs'>>) => {
      const saved = saveGuestProfile(partial, language, theme);
      setGuestProfile(saved);
      return saved;
    },
    [language, theme],
  );

  const exitGuestMode = useCallback((clearLocalData = false) => {
    if (clearLocalData) {
      clearGuestData();
      setGuestProfile(null);
    } else {
      setGuestModeActive(false);
    }
    setIsGuest(false);
  }, []);

  const clearMigrationNotice = useCallback(() => {
    setMigrationNotice(null);
  }, []);

  const clearUsernameTakenNotice = useCallback(() => {
    setUsernameTakenNotice(false);
  }, []);

  const retryGuestMigration = useCallback(async () => {
    if (!user || !profile || !account || !hasGuestDataToMigrate()) return;
    const migrated = await runGuestMigrationIfNeeded(user.uid, profile, account);
    setProfile(migrated.profile);
    setAccount(migrated.account);
  }, [account, profile, runGuestMigrationIfNeeded, user]);

  const saveProfile = useCallback(
    async (input: ProfileFormInput, onboardingCompleted = true) => {
      if (!user) return;
      const saved = await savePublicProfile(user.uid, input, onboardingCompleted);
      setProfile((prev) => ({
        ...prev,
        ...saved,
        username: prev?.username,
        usernameLower: prev?.usernameLower,
        hasCustomAvatar: prev?.hasCustomAvatar ?? false,
        avatarUpdatedAt: prev?.avatarUpdatedAt ?? 0,
        messagePrivacy: prev?.messagePrivacy ?? 'everyone',
        showOnlineStatus: prev?.showOnlineStatus ?? true,
        createdAt: prev?.createdAt ?? null,
      }));
    },
    [user],
  );

  const applyAvatarUpdate = useCallback((hasCustomAvatar: boolean, avatarUpdatedAt: number) => {
    setProfile((prev) =>
      prev ? { ...prev, hasCustomAvatar, avatarUpdatedAt } : prev,
    );
  }, []);

  const applyUsernameUpdate = useCallback((username: string) => {
    setProfile((prev) =>
      prev ? { ...prev, username, usernameLower: username } : prev,
    );
  }, []);

  const syncLanguagePreference = useCallback(
    async (nextLang: InterfaceLanguage) => {
      const prevLang = account?.interfaceLanguage ?? language;
      setLanguage(nextLang);
      if (!user && isGuest) {
        try {
          const saved = saveGuestProfile({ interfaceLanguage: nextLang }, nextLang, theme);
          setGuestProfile(saved);
        } catch {
          // Non-fatal
        }
        return;
      }
      if (!user || !account) return;
      setAccount((prev) => (prev ? { ...prev, interfaceLanguage: nextLang } : prev));
      try {
        await updateAccountPreferences(user.uid, { interfaceLanguage: nextLang });
      } catch (err) {
        setLanguage(prevLang);
        setAccount((prev) => (prev ? { ...prev, interfaceLanguage: prevLang } : prev));
        throw err;
      }
    },
    [account, isGuest, language, setLanguage, theme, user],
  );

  const syncNativeLanguagePreference = useCallback(
    async (bcp47: string) => {
      if (!user && isGuest) {
        const saved = saveGuestProfile({ nativeLanguage: bcp47 }, language, theme);
        setGuestProfile(saved);
        return;
      }
      if (!user) return;
      const prevNative = profile?.nativeLanguage ?? '';
      setProfile((prev) => (prev ? { ...prev, nativeLanguage: bcp47 } : prev));
      try {
        await updateNativeLanguage(user.uid, bcp47);
      } catch (err) {
        setProfile((prev) => (prev ? { ...prev, nativeLanguage: prevNative } : prev));
        throw err;
      }
    },
    [isGuest, language, profile?.nativeLanguage, theme, user],
  );

  const syncThemePreference = useCallback(
    async (nextTheme: ThemePreference) => {
      const prevTheme = account?.themePreference ?? theme;
      setTheme(nextTheme);
      if (!user && isGuest) {
        try {
          const saved = saveGuestProfile({ themePreference: nextTheme }, language, nextTheme);
          setGuestProfile(saved);
        } catch {
          // Non-fatal
        }
        return;
      }
      if (!user || !account) return;
      setAccount((prev) => (prev ? { ...prev, themePreference: nextTheme } : prev));
      try {
        await updateAccountPreferences(user.uid, { themePreference: nextTheme });
      } catch (err) {
        setTheme(prevTheme);
        setAccount((prev) => (prev ? { ...prev, themePreference: prevTheme } : prev));
        throw err;
      }
    },
    [account, isGuest, language, setTheme, theme, user],
  );

  const syncPrivacyPreferences = useCallback(
    async (prefs: { messagePrivacy?: MessagePrivacy; showOnlineStatus?: boolean }) => {
      if (!user) return;
      const prevSnapshot = profile
        ? {
            messagePrivacy: profile.messagePrivacy,
            showOnlineStatus: profile.showOnlineStatus,
          }
        : null;
      setProfile((prev) => (prev ? { ...prev, ...prefs } : prev));
      try {
        await updatePrivacyPreferences(user.uid, prefs);
      } catch (err) {
        if (prevSnapshot) {
          setProfile((prev) => (prev ? { ...prev, ...prevSnapshot } : prev));
        }
        throw err;
      }
    },
    [profile, user],
  );

  const retryLoadUserData = useCallback(async () => {
    if (user) {
      await loadOrCreateUserRecords(user);
    }
  }, [loadOrCreateUserRecords, user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        account,
        isGuest,
        guestProfile,
        migrationNotice,
        usernameTakenNotice,
        authReady,
        dataLoading,
        dataError,
        signInWithGoogle,
        createAnonymousAccount,
        linkGuestAccountWithGoogle,
        signOutUser,
        enterAsGuest,
        updateGuestProfile,
        exitGuestMode,
        clearMigrationNotice,
        clearUsernameTakenNotice,
        retryGuestMigration,
        saveProfile,
        applyAvatarUpdate,
        applyUsernameUpdate,
        syncLanguagePreference,
        syncNativeLanguagePreference,
        syncThemePreference,
        syncPrivacyPreferences,
        retryLoadUserData,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
