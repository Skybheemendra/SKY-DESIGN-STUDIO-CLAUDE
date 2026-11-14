import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import type { User } from '../types';

interface ToastItem {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppContextValue {
  user: User | null;
  wishlistIds: number[];
  loadingAuth: boolean;
  darkMode: boolean;
  googleClientId: string | null;
  toggleDarkMode: () => void;
  refreshAuth: () => Promise<User | null>;
  setUser: (user: User | null) => void;
  logout: () => Promise<void>;
  toggleWishlist: (planId: number) => Promise<boolean | null>;
  notify: {
    success: (msg: string) => void;
    error: (msg: string) => void;
    info: (msg: string) => void;
  };
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [googleClientId, setGoogleClientId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('sky_theme') === 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem('sky_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('sky_theme', 'light');
    }
  }, [darkMode]);

  const pushToast = useCallback((type: ToastItem['type'], message: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const notify = {
    success: (msg: string) => pushToast('success', msg),
    error: (msg: string) => pushToast('error', msg),
    info: (msg: string) => pushToast('info', msg),
  };

  const refreshAuth = useCallback(async (): Promise<User | null> => {
    try {
      const resp = await fetch('/api/auth/me', { credentials: 'include' });
      if (!resp.ok) {
        setUser(null);
        setWishlistIds([]);
        return null;
      }
      const data = (await resp.json()) as { user: User | null; wishlistIds: number[] };
      setUser(data.user);
      setWishlistIds(data.wishlistIds || []);
      return data.user;
    } catch {
      setUser(null);
      setWishlistIds([]);
      return null;
    } finally {
      setLoadingAuth(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
    fetch('/api/config')
      .then((r) => r.json())
      .then((d) => {
        if (d.googleClientId) setGoogleClientId(d.googleClientId);
      })
      .catch(() => {});
  }, [refreshAuth]);

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    setUser(null);
    setWishlistIds([]);
    pushToast('info', 'You have signed out.');
  };

  const toggleWishlist = async (planId: number): Promise<boolean | null> => {
    if (!user) {
      pushToast('info', 'Please sign in to save house plans to your wishlist.');
      return null;
    }
    try {
      const resp = await fetch('/api/wishlist/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ planId }),
      });
      if (!resp.ok) throw new Error('Failed to update wishlist');
      const data = (await resp.json()) as { saved: boolean };
      setWishlistIds((prev) =>
        data.saved ? Array.from(new Set([...prev, planId])) : prev.filter((id) => id !== planId)
      );
      pushToast('success', data.saved ? 'Plan saved to your wishlist.' : 'Removed from wishlist.');
      return data.saved;
    } catch {
      pushToast('error', 'Could not update wishlist.');
      return null;
    }
  };

  return (
    <AppContext.Provider
      value={{
        user,
        wishlistIds,
        loadingAuth,
        darkMode,
        googleClientId,
        toggleDarkMode: () => setDarkMode((d) => !d),
        refreshAuth,
        setUser,
        logout,
        toggleWishlist,
        notify,
      }}
    >
      {children}

      {/* Toast Notification Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 flex flex-col gap-2 max-w-sm pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex items-start gap-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 shadow-lg text-sm text-slate-900 dark:text-slate-100"
          >
            {t.type === 'success' && <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />}
            {t.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />}
            {t.type === 'info' && <Info className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />}
            <span className="flex-1 leading-snug">{t.message}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
