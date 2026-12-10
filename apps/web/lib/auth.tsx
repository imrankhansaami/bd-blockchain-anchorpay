"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { meRequest, notifyUnauthorized, setToken, getToken, loginRequest, registerRequest } from "./api";
import type { Merchant, User } from "./types";

interface AuthContextValue {
  user: User | null;
  merchant: Merchant | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ user: User; merchant: Merchant | null }>;
  register: (payload: {
    full_name: string;
    email: string;
    password: string;
    business_name: string;
    business_type: string;
    website?: string;
  }) => Promise<{ user: User; merchant: Merchant | null }>;
  logout: () => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const refresh = useCallback(async () => {
    if (!getToken()) {
      setUser(null);
      setMerchant(null);
      setLoading(false);
      return;
    }
    try {
      const me = await meRequest();
      setUser(me.user);
      setMerchant(me.merchant);
    } catch {
      setUser(null);
      setMerchant(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const onUnauthorized = () => {
      setUser(null);
      setMerchant(null);
      setLoading(false);
    };
    window.addEventListener("anchorpay:unauthorized", onUnauthorized);
    return () => window.removeEventListener("anchorpay:unauthorized", onUnauthorized);
  }, [refresh]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await loginRequest(email, password);
    setToken(result.access_token);
    setUser(result.user);
    setMerchant(result.merchant);
    return { user: result.user, merchant: result.merchant };
  }, []);

  const register = useCallback(
    async (payload: {
      full_name: string;
      email: string;
      password: string;
      business_name: string;
      business_type: string;
      website?: string;
    }) => {
      const result = await registerRequest(payload);
      setToken(result.access_token);
      setUser(result.user);
      setMerchant(result.merchant);
      return { user: result.user, merchant: result.merchant };
    },
    [],
  );

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setMerchant(null);
    router.push("/login");
  }, [router]);

  const value = useMemo(
    () => ({ user, merchant, loading, login, register, logout, refresh }),
    [user, merchant, loading, login, register, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}

export function useRequireAuth(role?: "merchant" | "admin" | "ops") {
  const auth = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (auth.loading) return;
    if (!auth.user) {
      router.replace("/login");
      return;
    }
    if (role && auth.user.role !== role && !(role === "admin" && auth.user.role === "ops")) {
      router.replace("/dashboard");
    }
  }, [auth.loading, auth.user, role, router]);

  return auth;
}

export { notifyUnauthorized };
