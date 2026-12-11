import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { FirebaseError } from 'firebase/app';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';

interface AuthContextValue {
  user: User | null;
  authLoading: boolean;
  authBusy: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function formatAuthError(error: unknown): string | null {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/popup-closed-by-user':
        return 'Sign-in popup was closed before completing Google authentication. Click "Sign in with Google" to try again.';
      case 'auth/cancelled-popup-request':
        return null;
      case 'auth/popup-blocked':
        return 'Sign-in popup was blocked by your browser. Allow popups for this site and try again.';
      case 'auth/unauthorized-domain': {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        return `Domain "${host}" is not authorized in Firebase Console (chainpulse-39dca → Authentication → Settings → Authorized domains). Add "${host}" and try again.`;
      }
      case 'auth/operation-not-allowed':
        return 'Google Sign-In is disabled in Firebase Console for chainpulse-39dca. Enable Google under Authentication → Sign-in method.';
      case 'auth/account-exists-with-different-credential':
        return 'An account already exists with this email using a different sign-in method.';
      case 'auth/user-disabled':
        return 'This user account has been disabled in Firebase Authentication.';
      case 'auth/invalid-api-key':
        return 'Firebase API key configuration is invalid for project chainpulse-39dca.';
      case 'auth/network-request-failed':
        return 'Network error while contacting Google Sign-In. Check your connection and try again.';
      default:
        return error.message || `Authentication failed (${error.code}).`;
    }
  }
  return error instanceof Error ? error.message : 'Unable to complete Google authentication.';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let resolved = false;
    const fallbackTimer = window.setTimeout(() => {
      if (!resolved) {
        setAuthLoading(false);
      }
    }, 2500);

    const unsubscribe = onAuthStateChanged(
      auth,
      (nextUser) => {
        resolved = true;
        window.clearTimeout(fallbackTimer);
        setUser(nextUser);
        setAuthLoading(false);
      },
      (err) => {
        resolved = true;
        window.clearTimeout(fallbackTimer);
        setAuthError(formatAuthError(err) ?? 'Failed to verify authentication session.');
        setAuthLoading(false);
      }
    );
    return () => {
      window.clearTimeout(fallbackTimer);
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const message = formatAuthError(err);
      if (message) {
        setAuthError(message);
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signOut(auth);
    } catch (err) {
      const message = formatAuthError(err);
      if (message) {
        setAuthError(message);
      }
    } finally {
      setAuthBusy(false);
    }
  }, []);

  const clearAuthError = useCallback(() => {
    setAuthError(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      authLoading,
      authBusy,
      authError,
      signInWithGoogle,
      signOutUser,
      clearAuthError,
    }),
    [user, authLoading, authBusy, authError, signInWithGoogle, signOutUser, clearAuthError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
