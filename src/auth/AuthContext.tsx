import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useNavigate } from "react-router-dom";
import { setUnauthorizedHandler } from "../api/client";
import { queryClient } from "../api/queryClient";
import type { AuthResponse } from "../api/types";
import { clearToken, getToken, setToken } from "./token";

// User summary from the login / accept / create-mess responses (contract §4).
// The JWT itself lives in auth/token.ts; this is the display copy, cached in localStorage['mm_user'].

const USER_KEY = "mm_user";

export type Role = "MessManager" | "Boarder";

export interface AuthUser {
  userId: number;
  fullName: string;
  username: string;
  email: string;
  role: Role | string;
  messId: number | null;
  messName: string | null;
  expiresAt: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isManager: boolean;
  /** Call after a successful login: stores the token and the user summary. */
  loginUser: (auth: AuthResponse) => void;
  /** Call when a response carries a new token (create mess, accept invitation): the MessId claim changed. */
  applySession: (session: {
    token: string;
    expiresAt: string;
    messId: number | null;
    messName: string | null;
  }) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && "userId" in parsed && "role" in parsed) {
      return parsed as AuthUser;
    }
  } catch {
    // Corrupt or blocked storage: treat as signed out.
  }
  return null;
}

function writeStoredUser(user: AuthUser | null): void {
  try {
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
    else localStorage.removeItem(USER_KEY);
  } catch {
    // Storage blocked: the in-memory copy still serves this tab.
  }
}

function toAuthUser(auth: AuthResponse): AuthUser {
  return {
    userId: auth.userId,
    fullName: auth.fullName,
    username: auth.username,
    email: auth.email,
    role: auth.role,
    messId: auth.messId,
    messName: auth.messName,
    expiresAt: auth.expiresAt,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [user, setUser] = useState<AuthUser | null>(() => {
    // A cached summary without a token is a stale leftover; drop it.
    return getToken() ? readStoredUser() : null;
  });

  const loginUser = useCallback((auth: AuthResponse) => {
    setToken(auth.token);
    const next = toAuthUser(auth);
    setUser(next);
    writeStoredUser(next);
  }, []);

  const applySession = useCallback<AuthContextValue["applySession"]>((session) => {
    setToken(session.token);
    setUser((prev) => {
      if (!prev) return prev;
      const next: AuthUser = {
        ...prev,
        expiresAt: session.expiresAt,
        messId: session.messId,
        messName: session.messName,
      };
      writeStoredUser(next);
      return next;
    });
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    writeStoredUser(null);
    queryClient.clear();
    navigate("/login", { replace: true });
  }, [navigate]);

  // 401 handler from the axios client: clear the session, then send the user to /login with a notice.
  // Already on /login → do nothing (no redirect loop).
  useEffect(() => {
    return setUnauthorizedHandler((next) => {
      setUser(null);
      writeStoredUser(null);
      if (window.location.pathname === "/login") return;
      navigate(`/login?next=${encodeURIComponent(next)}`, {
        replace: true,
        state: { notice: "Your session ended. Log in again." },
      });
    });
  }, [navigate]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null && getToken() !== null,
      isManager: user?.role === "MessManager",
      loginUser,
      applySession,
      logout,
    }),
    [user, loginUser, applySession, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
