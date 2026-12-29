import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '../services/firebase';
import {
  deleteAccount,
  logInWithEmail,
  logOut,
  signUpWithEmail,
  sendResetPassword,
} from '../services/authService';
import {
  clearStoredSession,
  getStoredSession,
  saveStoredSession,
} from '../services/secureSession';
import {
  clearCachedItems,
  hasCachedPerformances,
} from '../../performances/services/performancesCache';
import { markStartup } from '../../../utils/startupTiming';

type AuthContextValue = {
  user: User | null;
  cachedUid: string | null;
  isInitializing: boolean;
  isAuthenticated: boolean;
  signUp: (email: string, password: string) => Promise<void>;
  logIn: (email: string, password: string) => Promise<void>;
  logOut: () => Promise<void>;
  deleteAccount: (password: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [cachedUid, setCachedUid] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);

  useEffect(() => {
    let isAuthReady = false;

    async function restoreCachedSession() {
      const session = await getStoredSession();

      if (!session || !(await hasCachedPerformances(session.uid))) return;
      if (!isAuthReady) setCachedUid(session.uid);
    }

    restoreCachedSession().catch(() => {});

    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      isAuthReady = true;
      markStartup('auth ready');
      setUser(nextUser);
      setCachedUid(null);

      if (nextUser) {
        await saveStoredSession({
          uid: nextUser.uid,
          email: nextUser.email,
        });
      } else {
        await clearStoredSession();
        await clearCachedItems();
      }

      setIsInitializing(false);
    });

    return unsubscribe;
  }, []);

  async function handleSignUp(email: string, password: string) {
    await signUpWithEmail(email, password);
  }

  async function handleLogIn(email: string, password: string) {
    await logInWithEmail(email, password);
  }

  async function handleLogOut() {
    await logOut();
  }

  async function handleDeleteAccount(password: string) {
    await deleteAccount(password);
  }

  async function handleResetPassword(email: string) {
    await sendResetPassword(email);
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      cachedUid,
      isInitializing,
      isAuthenticated: Boolean(user),
      signUp: handleSignUp,
      logIn: handleLogIn,
      logOut: handleLogOut,
      deleteAccount: handleDeleteAccount,
      resetPassword: handleResetPassword,
    }),
    [user, cachedUid, isInitializing]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}