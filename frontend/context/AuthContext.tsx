"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api } from "@/lib/api";
import { User } from "@/lib/types";

interface AuthState {
  user: User | null;
  loading: boolean;
  cartCount: number;
  setUser: (user: User | null) => void;
  setCartCount: (count: number) => void;
  bumpCart: () => void;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthState>({
  user: null,
  loading: true,
  cartCount: 0,
  setUser: () => {},
  setCartCount: () => {},
  bumpCart: () => {},
  refresh: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const data = await api<{ user: User }>("/auth/me");
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch real cart count from backend when user is a customer
  const refreshCart = useCallback(async () => {
    try {
      const data = await api<{ cart: { items: { quantity: number }[] } }>("/cart");
      const count = data.cart.items.reduce((sum, i) => sum + i.quantity, 0);
      setCartCount(count);
    } catch {
      setCartCount(0);
    }
  }, []);

  // Called after adding to cart — increments optimistically then syncs
  const bumpCart = useCallback(() => {
    setCartCount((prev) => prev + 1);
    refreshCart();
  }, [refreshCart]);

  const logout = useCallback(async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch {
      /* cookies cleared server-side regardless */
    }
    setUser(null);
    setCartCount(0);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Load cart count when user logs in as customer
  useEffect(() => {
    if (user?.role === "customer") {
      refreshCart();
    } else {
      setCartCount(0);
    }
  }, [user, refreshCart]);

  return (
    <AuthContext.Provider
      value={{ user, loading, cartCount, setUser, setCartCount, bumpCart, refresh, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);