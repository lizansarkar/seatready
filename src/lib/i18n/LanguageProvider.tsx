"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useSession } from "next-auth/react";
import type { Language } from "@/types/seatready";
import { bn } from "./bn";
import { en } from "./en";
import { LANG_COOKIE_NAME, LANG_STORAGE_KEY } from "./constants";

export { LANG_COOKIE_NAME, LANG_STORAGE_KEY };

export interface LanguageContextValue {
  lang: Language;
  setLanguage: (lang: Language) => void;
  toggleLanguage: () => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const DICTIONARIES: Record<Language, Record<string, string>> = {
  BN: bn,
  EN: en,
};

function readCookieLanguage(): Language | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${LANG_COOKIE_NAME}=`));
  if (!match) return null;
  const value = match.slice(LANG_COOKIE_NAME.length + 1).toUpperCase();
  if (value === "BN" || value === "EN") return value;
  return null;
}

function persistClientLanguage(nextLang: Language): void {
  if (typeof document !== "undefined") {
    document.cookie = `${LANG_COOKIE_NAME}=${nextLang}; path=/; max-age=31536000; SameSite=Lax`;
    document.documentElement.lang = nextLang === "EN" ? "en" : "bn";
  }
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    }
  } catch {
    // Ignore storage quota or private browsing restrictions
  }
}

export interface LanguageProviderProps {
  children: React.ReactNode;
  initialLang?: Language;
}

export function LanguageProvider({ children, initialLang = "BN" }: LanguageProviderProps) {
  const [lang, setLangState] = useState<Language>(initialLang);
  const { status } = useSession();

  // Keep <html lang> aligned with state and recover localStorage only if no cookie exists yet
  useEffect(() => {
    const cookieLang = readCookieLanguage();
    if (!cookieLang) {
      try {
        const stored = window.localStorage.getItem(LANG_STORAGE_KEY)?.toUpperCase();
        if (stored === "BN" || stored === "EN") {
          setLangState(stored);
          persistClientLanguage(stored);
          return;
        }
      } catch {
        // Ignore storage access errors
      }
    }
    document.documentElement.lang = lang === "EN" ? "en" : "bn";
    // Only run once on mount to avoid fighting intentional toggles
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang === "EN" ? "en" : "bn";
    }
  }, [lang]);

  const setLanguage = useCallback(
    (nextLang: Language) => {
      setLangState(nextLang);
      persistClientLanguage(nextLang);

      if (status === "authenticated") {
        fetch("/api/user/preferences", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ preferredLanguage: nextLang }),
        }).catch(() => {
          // Silently ignore network/offline failures so UI stays responsive
        });
      }
    },
    [status]
  );

  const toggleLanguage = useCallback(() => {
    const nextLang: Language = lang === "BN" ? "EN" : "BN";
    setLanguage(nextLang);
  }, [lang, setLanguage]);

  const t = useCallback(
    (key: string): string => {
      return DICTIONARIES[lang][key] ?? DICTIONARIES.EN[key] ?? DICTIONARIES.BN[key] ?? key;
    },
    [lang]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({ lang, setLanguage, toggleLanguage, t }),
    [lang, setLanguage, toggleLanguage, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}
