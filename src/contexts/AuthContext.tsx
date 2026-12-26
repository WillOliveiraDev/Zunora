import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider, testConnection } from '../firebase/config.ts';
import { logAuthError, logAuthInfo } from '../firebase/authDiagnostics.ts';
import {
  createInitialUserPair,
  fetchUserData,
  savePublicProfile,
  updateAccountPreferences,
  updateNativeLanguage,
  updatePresenceHeartbeat,
  updatePrivacyPreferences,
} from '../firebase/profileService.ts';
import {
  InterfaceLanguage,
  MessagePrivacy,
  ProfileFormInput,
  PublicProfile,
  ThemePreference,
  UserAccount,
} from '../types/user.ts';
import { useI18n } from './I18nContext.tsx';
import { useTheme } from './ThemeContext.tsx';

interface AuthContextValue {
  user: User | null;
  profile: PublicProfile | null;
  account: UserAccount | null;
  authReady: boolean;
  dataLoading: boolean;
  dataError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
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
  const [authReady, setAuthReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const loadOrCreateUserRecords = useCallback(
    async (firebaseUser: User) => {
      setDataLoading(true);
      setDataError(null);
      try {
        const fetched = await fetchUserData(firebaseUser.uid);
        if (fetched.profile && fetched.account) {
          setProfile(fetched.profile);
          setAccount(fetched.account);
          setLanguage(fetched.account.interfaceLanguage);
          setTheme(fetched.account.themePreference);
        } else {
          const created = await createInitialUserPair({
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || '',
            photoURL: firebaseUser.photoURL || '',
            interfaceLanguage: language,
            themePreference: theme,
          });
          setProfile(created.profile);
          setAccount(created.account);
        }
      } catch (err) {
        logAuthError('post_login_profile', err);
        setDataError(err instanceof Error ? err.message : 'Unable to load profile');
      } finally {
        setDataLoading(false);
      }
    },
    [language, setLanguage, setTheme, theme],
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
        }
      },
      (err) => {
        logAuthError('onAuthStateChanged', err);
        setAuthReady(true);
      },
    );
    return unsubscribe;
  }, []);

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

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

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
    [account, language, setLanguage, user],
  );

  const syncNativeLanguagePreference = useCallback(
    async (bcp47: string) => {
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
    [profile?.nativeLanguage, user],
  );

  const syncThemePreference = useCallback(
    async (nextTheme: ThemePreference) => {
      const prevTheme = account?.themePreference ?? theme;
      setTheme(nextTheme);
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
    [account, setTheme, theme, user],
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
        authReady,
        dataLoading,
        dataError,
        signInWithGoogle,
        signOutUser,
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
