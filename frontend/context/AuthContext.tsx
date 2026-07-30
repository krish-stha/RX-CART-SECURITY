"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

import {
  usePathname,
  useRouter,
} from "next/navigation";
import { api } from "@/lib/api";
import { User } from "@/lib/types";

interface AuthState {
  user: User | null;
  loading: boolean;
  cartCount: number;
  setUser: (user: User | null) => void;
  setCartCount: (count: number) => void;
  bumpCart: () => void;
  refreshCart: () => Promise<void>;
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
  refreshCart: async () => {},
  refresh: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);

  const refreshCart = useCallback(async () => {
    try {
      const data = await api<{ cart: { items: { quantity: number }[] } }>("/cart");
      const count = data.cart.items.reduce((sum, i) => sum + i.quantity, 0);
      setCartCount(count);
    } catch {
      setCartCount(0);
    }
  }, []);

  const bumpCart = useCallback(() => {
    setCartCount((prev) => prev + 1);
    setTimeout(() => refreshCart(), 300);
  }, [refreshCart]);

  const refresh = useCallback(async () => {
    try {
      const data = await api<{ user: User }>("/auth/me");
      setUser(data.user);
      if (data.user.role === "customer") {
        await refreshCart();
      }
    } catch {
      setUser(null);
      setCartCount(0);
    } finally {
      setLoading(false);
    }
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

  useEffect(() => {
    if (
      loading ||
      !user?.passwordExpired ||
      pathname === "/account/security"
    ) {
      return;
    }

    router.replace(
      "/account/security?passwordExpired=1"
    );
  }, [
    loading,
    pathname,
    router,
    user,
  ]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        cartCount,
        setUser,
        setCartCount,
        bumpCart,
        refreshCart,
        refresh,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);