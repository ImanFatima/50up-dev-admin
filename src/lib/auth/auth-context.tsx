"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  logout as logoutRequest,
  refreshSession,
  signIn as signInRequest,
} from "@/lib/auth/auth-service";
import { setStoredAccessToken, subscribeToAccessToken } from "@/lib/auth/token-store";
import type { AuthUser } from "@/types/auth";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  accessToken: string | null;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  useEffect(() => {
    // The token store is the single source of truth for the current access
    // token — api-client.ts writes to it directly when it silently refreshes
    // a token in the background (outside any component), so this mirrors
    // that into React state. A token going to null (background refresh
    // failed — the refresh token itself is dead) means the session is truly
    // over, so drop the user back to unauthenticated.
    const unsubscribe = subscribeToAccessToken((token) => {
      setAccessToken(token);
      if (token === null) {
        setUser(null);
        setStatus("unauthenticated");
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    let cancelled = false;

    // Access tokens live in memory only (never localStorage), so on a fresh
    // page load we try to silently restore the session from the httpOnly
    // refresh cookie before falling back to "unauthenticated".
    refreshSession()
      .then((session) => {
        if (cancelled) return;
        setStoredAccessToken(session.accessToken);
        setUser(session.user);
        setStatus("authenticated");
      })
      .catch(() => {
        if (cancelled) return;
        setStoredAccessToken(null);
        setUser(null);
        setStatus("unauthenticated");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const session = await signInRequest(email, password);
    setStoredAccessToken(session.accessToken);
    setUser(session.user);
    setStatus("authenticated");
    return session.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await logoutRequest();
    } finally {
      setStoredAccessToken(null);
      setUser(null);
      setStatus("unauthenticated");
    }
  }, []);

  const value = useMemo(
    () => ({ status, user, accessToken, login, logout }),
    [status, user, accessToken, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
