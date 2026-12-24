import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { apiRequest, setAuthToken } from '../lib/api';
import { auth, signOutFirebase, testConnection } from '../lib/firebase';
import { ensureUserProfile } from '../lib/firestoreStore';
import { TRANSLATIONS, type Translations } from '../i18n/translations';
import type { AuthUser, Language, SystemStatus, WasteCategory } from '../types/eco';

export type AppView = 'home' | 'scanner' | 'assistant' | 'centres' | 'report' | 'dashboard' | 'admin';

interface AppContextValue {
  view: AppView;
  setView: (v: AppView) => void;
  language: Language;
  setLanguage: (l: Language) => void;
  t: Translations;
  user: AuthUser | null;
  authReady: boolean;
  firebaseConnected: boolean;
  status: SystemStatus;
  refreshStatus: () => Promise<void>;
  loginWithToken: (token: string, user: AuthUser) => void;
  logout: () => void;
  authModalOpen: boolean;
  openAuthModal: (initialTab?: 'signin' | 'register' | 'admin') => void;
  closeAuthModal: () => void;
  authModalTab: 'signin' | 'register' | 'admin';
  pendingGuideCategory: Exclude<WasteCategory, 'unknown'> | null;
  setPendingGuideCategory: (c: Exclude<WasteCategory, 'unknown'> | null) => void;
  pendingAssistantTab: 'guides' | 'chat';
  setPendingAssistantTab: (tab: 'guides' | 'chat') => void;
  pendingChatPrompt: string | null;
  setPendingChatPrompt: (p: string | null) => void;
  pendingMapFilter: WasteCategory | 'all';
  setPendingMapFilter: (c: WasteCategory | 'all') => void;
}

const DEFAULT_STATUS: SystemStatus = {
  mongoConfigured: false,
  mongoConnected: false,
  geminiConfigured: true,
  adminPasscodeConfigured: false,
  adminBootstrapRequired: false,
};

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [view, setViewState] = useState<AppView>('home');
  const [language, setLanguage] = useState<Language>('en');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [firebaseConnected, setFirebaseConnected] = useState(true);
  const [status, setStatus] = useState<SystemStatus>(DEFAULT_STATUS);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'signin' | 'register' | 'admin'>('signin');
  const [pendingGuideCategory, setPendingGuideCategory] = useState<Exclude<WasteCategory, 'unknown'> | null>(null);
  const [pendingAssistantTab, setPendingAssistantTab] = useState<'guides' | 'chat'>('guides');
  const [pendingChatPrompt, setPendingChatPrompt] = useState<string | null>(null);
  const [pendingMapFilter, setPendingMapFilter] = useState<WasteCategory | 'all'>('all');

  const setView = useCallback((next: AppView) => {
    setViewState(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const refreshStatus = useCallback(async () => {
    try {
      const data = await apiRequest<SystemStatus>('/api/status');
      setStatus(data);
    } catch {
      // Keep previous status silently if transient network error
    }
  }, []);

  useEffect(() => {
    refreshStatus();
    testConnection().then((ok) => setFirebaseConnected(ok));
  }, [refreshStatus]);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!active) return;
      if (!fbUser) {
        setAuthToken(null);
        setUser(null);
        setAuthReady(true);
        return;
      }
      try {
        const profile = await ensureUserProfile(fbUser, language);
        if (!active) return;
        setUser(profile);
        if (profile.language && (profile.language === 'en' || profile.language === 'kn' || profile.language === 'hi')) {
          setLanguage(profile.language);
        }
      } catch (err) {
        console.error('Failed to sync user profile:', err);
        if (active) {
          setUser({
            id: fbUser.uid,
            name: fbUser.displayName || fbUser.email?.split('@')[0] || 'EcoBot User',
            email: fbUser.email || '',
            role: 'user',
            language,
          });
        }
      } finally {
        if (active) setAuthReady(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const loginWithToken = useCallback(
    (token: string, loggedInUser: AuthUser) => {
      setAuthToken(token);
      setUser(loggedInUser);
      if (loggedInUser.language) {
        setLanguage(loggedInUser.language);
      }
      setAuthModalOpen(false);
    },
    []
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    signOutFirebase().catch((err) => console.error('Sign out error:', err));
    setViewState((prev) => (prev === 'admin' ? 'home' : prev));
  }, []);

  const openAuthModal = useCallback(
    (initialTab: 'signin' | 'register' | 'admin' = 'signin') => {
      setAuthModalTab(initialTab);
      setAuthModalOpen(true);
    },
    []
  );

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  return (
    <AppContext.Provider
      value={{
        view,
        setView,
        language,
        setLanguage,
        t: TRANSLATIONS[language],
        user,
        authReady,
        firebaseConnected,
        status,
        refreshStatus,
        loginWithToken,
        logout,
        authModalOpen,
        openAuthModal,
        closeAuthModal,
        authModalTab,
        pendingGuideCategory,
        setPendingGuideCategory,
        pendingAssistantTab,
        setPendingAssistantTab,
        pendingChatPrompt,
        setPendingChatPrompt,
        pendingMapFilter,
        setPendingMapFilter,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
