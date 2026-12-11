import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  isSignInWithEmailLink,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  sendSignInLinkToEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithEmailLink,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { ADMIN_BOOTSTRAP_EMAIL, auth, googleProvider, testConnection } from '../lib/firebase';
import { DEFAULT_SITE_SETTINGS } from '../data/catalogSeed';
import {
  fetchPublicDirectoryData,
  fetchUserRecord,
} from '../services/directoryService';
import type {
  AgencyItem,
  CategoryItem,
  CityItem,
  CountryItem,
  ProfileItem,
  ReviewItem,
  SiteSettings,
  UserPrivate,
  UserPublic,
} from '../types/directory';

export interface SavedLocation {
  countrySlug: string;
  citySlug?: string;
  areaSlug?: string;
}

export type DirectoryDivision =
  | 'all'
  | 'escort'
  | 'escort:female'
  | 'escort:male'
  | 'escort:transgender'
  | 'dance'
  | 'dance:female'
  | 'dance:male'
  | 'dance:transgender'
  | 'spa'
  | 'spa:female'
  | 'spa:male'
  | 'spa:transgender'
  | 'Female Escorts'
  | 'Male Escorts'
  | 'Transgender Escorts'
  | 'Dance'
  | 'Spa'
  | 'individual'
  | 'agency';

export type UiLanguage = 'en' | 'es';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'error';
}

interface AppContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  publicUser: UserPublic | null;
  privateUser: UserPrivate | null;
  isAdmin: boolean;
  loadingDirectory: boolean;
  settings: SiteSettings;
  countries: CountryItem[];
  cities: CityItem[];
  categories: CategoryItem[];
  agencies: AgencyItem[];
  profiles: ProfileItem[];
  reviews: ReviewItem[];
  selectedLocation: SavedLocation | null;
  setSelectedLocation: (loc: SavedLocation | null) => void;
  preferredDivision: DirectoryDivision;
  setPreferredDivision: (div: DirectoryDivision) => void;
  uiLanguage: UiLanguage;
  setUiLanguage: (lang: UiLanguage) => void;
  favoriteIds: string[];
  isFavorite: (profileId: string) => boolean;
  toggleFavorite: (profileId: string, label?: string) => void;
  signInWithGoogle: () => Promise<User | null>;
  signInWithEmail: (
    email: string,
    password: string,
    rememberMe: boolean
  ) => Promise<{ user: User | null; errorCode?: string; errorMessage?: string }>;
  registerWithEmail: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<{ user: User | null; errorCode?: string; errorMessage?: string }>;
  sendPasswordReset: (
    email: string
  ) => Promise<{ ok: boolean; errorCode?: string; errorMessage?: string }>;
  sendEmailSignInLink: (
    email: string
  ) => Promise<{ ok: boolean; errorCode?: string; errorMessage?: string }>;
  completeEmailSignInLink: (
    email: string,
    href: string
  ) => Promise<{ user: User | null; errorCode?: string; errorMessage?: string }>;
  resendEmailConfirmation: (
    email?: string,
    password?: string
  ) => Promise<{ ok: boolean; alreadyVerified?: boolean; errorCode?: string; errorMessage?: string }>;
  logout: () => Promise<void>;
  refreshDirectory: () => Promise<void>;
  refreshUserProfile: () => Promise<void>;
  notify: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [publicUser, setPublicUser] = useState<UserPublic | null>(null);
  const [privateUser, setPrivateUser] = useState<UserPrivate | null>(null);
  const [isAdminDoc, setIsAdminDoc] = useState(false);

  const [loadingDirectory, setLoadingDirectory] = useState(true);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [countries, setCountries] = useState<CountryItem[]>([]);
  const [cities, setCities] = useState<CityItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [agencies, setAgencies] = useState<AgencyItem[]>([]);
  const [profiles, setProfiles] = useState<ProfileItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);

  const LOCATION_STORAGE_KEY = 'serenespace_selected_location_v1';
  const [selectedLocation, setSelectedLocationState] = useState<SavedLocation | null>(() => {
    try {
      const raw = window.localStorage.getItem(LOCATION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SavedLocation;
      if (parsed && typeof parsed.countrySlug === 'string' && parsed.countrySlug.length > 0) {
        return parsed;
      }
    } catch {
      // ignore storage failure
    }
    return null;
  });

  const setSelectedLocation = useCallback((loc: SavedLocation | null) => {
    setSelectedLocationState(loc);
    try {
      if (loc && loc.countrySlug) {
        window.localStorage.setItem(LOCATION_STORAGE_KEY, JSON.stringify(loc));
      } else {
        window.localStorage.removeItem(LOCATION_STORAGE_KEY);
      }
    } catch {
      // ignore storage failure
    }
  }, []);

  const [preferredDivision, setPreferredDivision] = useState<DirectoryDivision>('escort:female');

  const LANG_STORAGE_KEY = 'serenespace_ui_lang_v1';
  const [uiLanguage, setUiLanguageState] = useState<UiLanguage>(() => {
    try {
      const raw = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (raw === 'es') return 'es';
    } catch {
      // ignore storage failure
    }
    return 'en';
  });

  const setUiLanguage = useCallback((lang: UiLanguage) => {
    setUiLanguageState(lang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore storage failure
    }
  }, []);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((text: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const FAV_STORAGE_KEY = 'serenespace_favorites_v1';
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem(FAV_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  const isFavorite = useCallback(
    (profileId: string) => favoriteIds.includes(profileId),
    [favoriteIds]
  );

  const toggleFavorite = useCallback(
    (profileId: string, label?: string) => {
      setFavoriteIds((prev) => {
        const exists = prev.includes(profileId);
        const next = exists ? prev.filter((id) => id !== profileId) : [profileId, ...prev];
        try {
          window.localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage failure
        }
        notify(
          exists
            ? `${label || 'Listing'} removed from Saved Favorites.`
            : `${label || 'Listing'} saved to Favorites.`,
          exists ? 'info' : 'success'
        );
        return next;
      });
    },
    [notify]
  );

  const refreshDirectory = useCallback(async () => {
    setLoadingDirectory(true);
    try {
      const data = await fetchPublicDirectoryData();
      setSettings(data.settings);
      setCountries(data.countries);
      setCities(data.cities);
      setCategories(data.categories);
      setAgencies(data.agencies);
      setProfiles(data.profiles);
      setReviews(data.reviews);
    } catch (err) {
      console.error('Failed to load directory data:', err);
    } finally {
      setLoadingDirectory(false);
    }
  }, []);

  const refreshUserProfile = useCallback(async () => {
    if (!auth.currentUser) {
      setPublicUser(null);
      setPrivateUser(null);
      setIsAdminDoc(false);
      return;
    }
    try {
      const rec = await fetchUserRecord(auth.currentUser.uid);
      setPublicUser(rec.publicUser);
      setPrivateUser(rec.privateUser);
      setIsAdminDoc(rec.isAdminDoc);
    } catch (err) {
      console.error('Failed to fetch user profile:', err);
    }
  }, []);

  useEffect(() => {
    void testConnection();
    void refreshDirectory();
  }, [refreshDirectory]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          const rec = await fetchUserRecord(user.uid);
          setPublicUser(rec.publicUser);
          setPrivateUser(rec.privateUser);
          setIsAdminDoc(rec.isAdminDoc);
        } catch {
          setPublicUser(null);
          setPrivateUser(null);
          setIsAdminDoc(false);
        }
      } else {
        setPublicUser(null);
        setPrivateUser(null);
        setIsAdminDoc(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const extractAuthError = (err: unknown): { code: string; message: string } => {
    const anyErr = err as { code?: string; message?: string };
    return {
      code: anyErr?.code || 'auth/unknown',
      message: anyErr?.message || 'Authentication failed.',
    };
  };

  const signInWithGoogle = useCallback(async (): Promise<User | null> => {
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      notify('Signed in successfully.', 'success');
      return cred.user;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was canceled or blocked.';
      notify(msg, 'error');
      return null;
    }
  }, [notify]);

  const signInWithEmail = useCallback(
    async (
      email: string,
      password: string,
      rememberMe: boolean
    ): Promise<{ user: User | null; errorCode?: string; errorMessage?: string }> => {
      try {
        await setPersistence(
          auth,
          rememberMe ? browserLocalPersistence : browserSessionPersistence
        );
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        if (!cred.user.emailVerified) {
          notify('Please verify your email address from the confirmation link sent to your inbox.', 'info');
        } else {
          notify('Signed in successfully.', 'success');
        }
        return { user: cred.user };
      } catch (err) {
        const { code, message } = extractAuthError(err);
        return { user: null, errorCode: code, errorMessage: message };
      }
    },
    [notify]
  );

  const registerWithEmail = useCallback(
    async (
      email: string,
      password: string,
      displayName: string
    ): Promise<{ user: User | null; errorCode?: string; errorMessage?: string }> => {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (displayName.trim()) {
          await updateProfile(cred.user, { displayName: displayName.trim().slice(0, 80) });
        }
        await sendEmailVerification(cred.user, {
          url: `${window.location.origin}/auth`,
        });
        notify('Account created. A confirmation email has been sent to your inbox.', 'success');
        return { user: cred.user };
      } catch (err) {
        const { code, message } = extractAuthError(err);
        return { user: null, errorCode: code, errorMessage: message };
      }
    },
    [notify]
  );

  const sendPasswordReset = useCallback(
    async (
      email: string
    ): Promise<{ ok: boolean; errorCode?: string; errorMessage?: string }> => {
      try {
        await sendPasswordResetEmail(auth, email.trim(), {
          url: `${window.location.origin}/auth`,
        });
        notify('Password reset instructions have been sent to your email.', 'success');
        return { ok: true };
      } catch (err) {
        const { code, message } = extractAuthError(err);
        return { ok: false, errorCode: code, errorMessage: message };
      }
    },
    [notify]
  );

  const sendEmailSignInLink = useCallback(
    async (
      email: string
    ): Promise<{ ok: boolean; errorCode?: string; errorMessage?: string }> => {
      try {
        const normalized = email.trim();
        await sendSignInLinkToEmail(auth, normalized, {
          url: `${window.location.origin}/auth`,
          handleCodeInApp: true,
        });
        try {
          window.localStorage.setItem('serenespace_email_link_address', normalized);
        } catch {
          // ignore storage issue
        }
        notify('A 2FA sign-in link has been sent to your email address.', 'success');
        return { ok: true };
      } catch (err) {
        const { code, message } = extractAuthError(err);
        return { ok: false, errorCode: code, errorMessage: message };
      }
    },
    [notify]
  );

  const completeEmailSignInLink = useCallback(
    async (
      email: string,
      href: string
    ): Promise<{ user: User | null; errorCode?: string; errorMessage?: string }> => {
      try {
        if (!isSignInWithEmailLink(auth, href)) {
          return { user: null, errorCode: 'auth/invalid-link', errorMessage: 'Invalid sign-in link.' };
        }
        const cred = await signInWithEmailLink(auth, email.trim(), href);
        try {
          window.localStorage.removeItem('serenespace_email_link_address');
        } catch {
          // ignore
        }
        notify('Email 2FA verification succeeded. You are now signed in.', 'success');
        return { user: cred.user };
      } catch (err) {
        const { code, message } = extractAuthError(err);
        return { user: null, errorCode: code, errorMessage: message };
      }
    },
    [notify]
  );

  const resendEmailConfirmation = useCallback(
    async (
      email?: string,
      password?: string
    ): Promise<{ ok: boolean; alreadyVerified?: boolean; errorCode?: string; errorMessage?: string }> => {
      try {
        let targetUser = auth.currentUser;
        if (!targetUser && email && password) {
          const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
          targetUser = cred.user;
        }
        if (!targetUser) {
          return {
            ok: false,
            errorCode: 'auth/requires-credentials',
            errorMessage: 'Enter your email and password to resend your confirmation email.',
          };
        }
        await targetUser.reload();
        if (targetUser.emailVerified) {
          return { ok: true, alreadyVerified: true };
        }
        await sendEmailVerification(targetUser, {
          url: `${window.location.origin}/auth`,
        });
        notify('Confirmation email re-sent. Please check your inbox and spam folder.', 'success');
        return { ok: true, alreadyVerified: false };
      } catch (err) {
        const { code, message } = extractAuthError(err);
        return { ok: false, errorCode: code, errorMessage: message };
      }
    },
    [notify]
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    setPublicUser(null);
    setPrivateUser(null);
    setIsAdminDoc(false);
    notify('You have signed out.', 'info');
  }, [notify]);

  const isAdmin = Boolean(
    firebaseUser &&
      firebaseUser.emailVerified &&
      (firebaseUser.email === ADMIN_BOOTSTRAP_EMAIL || isAdminDoc)
  );

  return (
    <AppContext.Provider
      value={{
        authReady,
        firebaseUser,
        publicUser,
        privateUser,
        isAdmin,
        loadingDirectory,
        settings,
        countries,
        cities,
        categories,
        agencies,
        profiles,
        reviews,
        selectedLocation,
        setSelectedLocation,
        preferredDivision,
        setPreferredDivision,
        uiLanguage,
        setUiLanguage,
        favoriteIds,
        isFavorite,
        toggleFavorite,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        sendPasswordReset,
        sendEmailSignInLink,
        completeEmailSignInLink,
        resendEmailConfirmation,
        logout,
        refreshDirectory,
        refreshUserProfile,
        notify,
      }}
    >
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`pointer-events-auto border px-4 py-3 text-sm shadow-sm ${
                t.tone === 'error'
                  ? 'bg-[#2C1515] border-[#7F1D1D] text-[#FCA5A5]'
                  : t.tone === 'success'
                  ? 'bg-[#122618] border-[#166534] text-[#86EFAC]'
                  : 'bg-[#222222] border-[#F2B705] text-[#F5F5F4]'
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
