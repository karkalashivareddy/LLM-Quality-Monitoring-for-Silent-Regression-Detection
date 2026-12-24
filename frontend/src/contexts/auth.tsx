"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, setAccessToken, getAccessToken, refreshAccessToken, clearSessionData } from "@/api/client";

interface User {
  id: string;
  email: string;
  name?: string;
  role?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function normalizeUser(data: any): User {
  return {
    id: data.id,
    email: data.email,
    name: data.name ?? data.email,
    role: data.role,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      const data = await api.get<any>("/me");
      setUser(normalizeUser(data));
    } catch {
      setUser(null);
      throw new Error("me failed");
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      try {
        const token = getAccessToken();
        if (token) {
          await refreshUser();
        } else {
          // Try cookie-based refresh on first load.
          await refreshAccessToken();
          await refreshUser();
        }
      } catch {
        setAccessToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    void initAuth();
  }, []);

  const login = async (email: string, password: string) => {
    const data = await api.post<any>("/auth/login", { email, password });
    const token = data.accessToken ?? data.access_token;
    if (!token) throw new Error("No access token returned by login");
    const nextUser = normalizeUser(data.user ?? data);
    if (user && user.id !== nextUser.id) await clearSessionData();
    setAccessToken(token);
    setUser(nextUser);
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout", {});
    } finally {
      await clearSessionData();
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
