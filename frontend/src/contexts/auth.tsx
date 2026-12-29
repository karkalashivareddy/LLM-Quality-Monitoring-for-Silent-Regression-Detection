"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { api, setAccessToken, getAccessToken, refreshAccessToken, clearSessionData } from "@/api/client";
import { AuthContext, type User } from "@/contexts/auth-context";
import { frontendShowcase } from "@/config/showcase";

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
  const [loading, setLoading] = useState(!frontendShowcase);
  const authEpochRef = useRef(0);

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
    if (frontendShowcase) return;
    const initialAuthEpoch = authEpochRef.current;
    let mounted = true;
    const isCurrent = () => mounted && authEpochRef.current === initialAuthEpoch;
    const initAuth = async () => {
      try {
        const token = getAccessToken();
        if (!token) {
          // Try cookie-based refresh on first load.
          await refreshAccessToken();
        }
        const data = await api.get<any>("/me");
        if (isCurrent()) setUser(normalizeUser(data));
      } catch {
        if (isCurrent()) {
          setAccessToken(null);
          setUser(null);
        }
      } finally {
        if (isCurrent()) setLoading(false);
      }
    };
    void initAuth();
    return () => { mounted = false; };
  }, []);

  const login = async (email: string, password: string) => {
    if (frontendShowcase) throw new Error("Sign-in requires the local backend.");
    const loginEpoch = ++authEpochRef.current;
    try {
      const data = await api.post<any>("/auth/login", { email, password });
      const token = data.accessToken ?? data.access_token;
      if (!token) throw new Error("No access token returned by login");
      const nextUser = normalizeUser(data.user ?? data);
      if (authEpochRef.current !== loginEpoch) return;
      if (user && user.id !== nextUser.id) await clearSessionData();
      if (authEpochRef.current !== loginEpoch) return;
      setAccessToken(token);
      setUser(nextUser);
      setLoading(false);
    } catch (error) {
      if (authEpochRef.current === loginEpoch) setLoading(false);
      throw error;
    }
  };

  const logout = async () => {
    const logoutEpoch = ++authEpochRef.current;
    try {
      await api.post("/auth/logout", {});
    } finally {
      if (authEpochRef.current === logoutEpoch) {
        await clearSessionData();
        setUser(null);
        setLoading(false);
      }
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}
