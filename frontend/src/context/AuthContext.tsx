import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { loginUser, registerUser } from '../api/auth';
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
  setUnauthorizedHandler,
} from '../api/client';
import type { AuthUser, LoginPayload, RegisterPayload, RegisterResponse } from '../types/api';
import { decodeJwtUser } from '../utils/jwt';

export interface AuthContextValue {
  token: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<RegisterResponse>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

interface AuthState {
  token: string | null;
  user: AuthUser | null;
}

function readInitialAuthState(): AuthState {
  const stored = getStoredToken();
  if (!stored) {
    return { token: null, user: null };
  }

  const decoded = decodeJwtUser(stored);
  if (!decoded) {
    clearStoredToken();
    return { token: null, user: null };
  }

  return { token: stored, user: decoded };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<AuthState>(readInitialAuthState);

  const logout = useCallback(() => {
    clearStoredToken();
    setAuth({ token: null, user: null });
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => {
      setUnauthorizedHandler(null);
    };
  }, [logout]);

  useEffect(() => {
    if (!auth.user) {
      return;
    }

    const msUntilExpiry = auth.user.exp * 1000 - Date.now();
    if (msUntilExpiry <= 0) {
      const immediateTimer = window.setTimeout(logout, 0);
      return () => window.clearTimeout(immediateTimer);
    }

    const timeoutId = window.setTimeout(logout, msUntilExpiry);
    return () => window.clearTimeout(timeoutId);
  }, [auth.user, logout]);

  const login = useCallback(async (payload: LoginPayload): Promise<void> => {
    const { token } = await loginUser(payload);
    const decoded = decodeJwtUser(token);

    if (!decoded) {
      clearStoredToken();
      throw new Error('Received an invalid authentication token from the server.');
    }

    setStoredToken(token);
    setAuth({ token, user: decoded });
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<RegisterResponse> => {
    return registerUser(payload);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      token: auth.token,
      user: auth.user,
      isAuthenticated: Boolean(auth.token && auth.user),
      isAdmin: auth.user?.role === 'ADMIN',
      login,
      register,
      logout,
    }),
    [auth.token, auth.user, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
