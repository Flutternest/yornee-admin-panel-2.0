import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import type { User } from "@/types/auth";
import { isAuthEnabled } from "@/config/env";
import { onSessionInvalidated } from "@/lib/session";
import * as authApi from "@/lib/auth";

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  signIn: () => void;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [uiLoggedIn, setUiLoggedIn] = useState(false);
  const [loading, setLoading] = useState(isAuthEnabled);

  const refreshUser = async () => {
    if (!isAuthEnabled) return;
    const currentUser = await authApi.fetchCurrentUser();
    setUser(currentUser);
  };

  useEffect(() => {
    if (!isAuthEnabled) {
      setLoading(false);
      return;
    }

    authApi.restoreSession().then((currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!isAuthEnabled) return;

    return onSessionInvalidated(() => {
      setUser(null);
    });
  }, []);

  const signIn = () => {
    if (!isAuthEnabled) {
      setUiLoggedIn(true);
    }
  };

  const signOut = async () => {
    if (isAuthEnabled) {
      await authApi.logout();
      setUser(null);
      return;
    }
    setUiLoggedIn(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: isAuthEnabled ? !!user : uiLoggedIn,
        loading,
        signIn,
        signOut,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
