import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { User, Token, CartItem, Policy, ThemeMode, Language } from '../types';
import { authApi, userApi } from '../api/client';
import { TRANSLATIONS } from '../utils/translations';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  consentGiven: boolean;           // has user agreed to share personal data?
  cart: CartItem[];                // policies added to cart
  themeMode: ThemeMode;            // current active theme
  language: Language;              // 'en' | 'hi'
  t: typeof TRANSLATIONS.en;       // current dictionary
  login: (email: string, password: string) => Promise<boolean>;
  verifyLoginOtp: (email: string, code: string) => Promise<void>;
  register: (email: string, password: string, fullName?: string, userType?: string) => Promise<boolean>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  giveConsent: () => void;         // user clicks "I agree" on consent dialog
  addToCart: (policy: Policy) => void;
  removeFromCart: (policyId: number) => void;
  clearCart: () => void;
  setThemeMode: (mode: ThemeMode) => void;
  setLanguage: (lang: Language) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('access_token'));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('access_token')));

  // Consent: persisted in localStorage so it survives page refresh
  const [consentGiven, setConsentGiven] = useState<boolean>(
    localStorage.getItem('consent') === 'true'
  );

  // Cart: persisted in localStorage
  const [cart, setCart] = useState<CartItem[]>(() => {
    try { return JSON.parse(localStorage.getItem('cart') || '[]'); }
    catch { return []; }
  });

  // Theme: persisted in localStorage
  const [themeMode, setThemeModeState] = useState<ThemeMode>(
    (localStorage.getItem('theme') as ThemeMode) || 'light'
  );

  // Language: persisted in localStorage ('en' or 'hi')
  const [language, setLanguageState] = useState<Language>(
    (localStorage.getItem('language') as Language) || 'en'
  );

  const setLanguage = useCallback((lang: Language) => {
    localStorage.setItem('language', lang);
    setLanguageState(lang);
  }, []);

  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  const completeLogin = useCallback(async (data: Token) => {
    localStorage.setItem('access_token', data.access_token);
    localStorage.setItem('refresh_token', data.refresh_token);
    setToken(data.access_token);
    const meResp = await userApi.getMe();
    setUser(meResp.data);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setLoading(true);
    try {
      const { data } = await authApi.login({ email, password });
      if ('otp_required' in data) return true;
      await completeLogin(data);
      return false;
    } finally {
      setLoading(false);
    }
  }, [completeLogin]);

  const verifyLoginOtp = useCallback(async (email: string, code: string) => {
    setLoading(true);
    try {
      const { data } = await authApi.verifyOtp({ email, code });
      await completeLogin(data);
    } finally {
      setLoading(false);
    }
  }, [completeLogin]);

  const register = useCallback(async (email: string, password: string, fullName?: string, userType?: string) => {
    setLoading(true);
    try {
      await authApi.register({ email, password, full_name: fullName, user_type: userType });
      return await login(email, password);
    } finally {
      setLoading(false);
    }
  }, [login]);

  const logout = useCallback(() => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    localStorage.removeItem('cart');
    setToken(null);
    setUser(null);
    setCart([]);
    window.location.href = '/login';
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    try {
      const { data } = await userApi.getMe();
      setUser(data);
    } catch {
      logout();
    }
  }, [token, logout]);

  useEffect(() => {
    if (!token) {
      setLoading(false);
      setUser(null);
      return;
    }
    let active = true;
    setLoading(true);
    userApi.getMe()
      .then(({ data }) => {
        if (active) setUser(data);
      })
      .catch(() => {
        if (active) logout();
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [token, logout]);

  // User clicks "I agree to share my data" on the consent dialog
  const giveConsent = useCallback(() => {
    localStorage.setItem('consent', 'true');
    setConsentGiven(true);
  }, []);

  // Add policy to cart — prevent duplicates
  const addToCart = useCallback((policy: Policy) => {
    setCart((prev) => {
      if (prev.find((item) => item.policy.id === policy.id)) return prev;
      const updated = [...prev, { policy, added_at: new Date().toISOString() }];
      localStorage.setItem('cart', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const removeFromCart = useCallback((policyId: number) => {
    setCart((prev) => {
      const updated = prev.filter((item) => item.policy.id !== policyId);
      localStorage.setItem('cart', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const clearCart = useCallback(() => {
    localStorage.removeItem('cart');
    setCart([]);
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    localStorage.setItem('theme', mode);
    setThemeModeState(mode);
  }, []);

  return (
    <AuthContext.Provider value={{
      user, token, loading, consentGiven, cart, themeMode, language, t,
      login, verifyLoginOtp, register, logout, refreshUser,
      giveConsent, addToCart, removeFromCart, clearCart, setThemeMode, setLanguage,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
