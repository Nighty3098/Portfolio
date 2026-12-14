import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from "react";
import en from "../locales/en.json";
import ru from "../locales/ru.json";
import { detectLocation } from "../api/location";

type Locale = "en" | "ru";
type Translations = Record<string, unknown>;

const translations: Record<Locale, Translations> = { en, ru };

function getNestedValue(obj: Translations, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

function interpolate(str: string, params?: Record<string, string | number>): string {
  if (!params) return str;
  return str.replace(/\{\{(.+?)\}\}/g, (_, key) => {
    const k = (key as string).trim();
    return params[k] !== undefined ? String(params[k]) : `{{${k}}}`;
  });
}

interface I18nContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
  tt: (key: string) => unknown;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export const I18nProvider: React.FC<{ readonly children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(() => {
    if (typeof window === "undefined") return "en";
    const saved = localStorage.getItem("locale");
    if (saved === "en" || saved === "ru") return saved;
    // Use the browser language synchronously so the first paint is already correct.
    const languages = navigator.languages?.length
      ? navigator.languages
      : [navigator.language || ""];
    for (const language of languages) {
      const low = language.toLowerCase();
      if (low.startsWith("ru")) return "ru";
      if (low.startsWith("en")) return "en";
    }
    return "en";
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = localStorage.getItem("locale");
    if (saved === "en" || saved === "ru") return;

    const languages = navigator.languages?.length
      ? navigator.languages
      : [navigator.language || ""];
    const known = languages.some((l) => {
      const low = l.toLowerCase();
      return low.startsWith("ru") || low.startsWith("en");
    });
    if (known) return;

    // Unknown browser language: fall back to a rough geo guess.
    detectLocation()
      .then((data) => {
        const detected: Locale = data.country === "RU" ? "ru" : "en";
        setLocaleState(detected);
      })
      .catch(() => {
        setLocaleState("en");
      });
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    if (typeof window !== "undefined") localStorage.setItem("locale", l);
  }, []);

  const t = useCallback((key: string, params?: Record<string, string | number>): string => {
    const value = getNestedValue(translations[locale], key);
    if (typeof value === "string") {
      return interpolate(value, params);
    }
    return key;
  }, [locale]);

  const tt = useCallback((key: string): unknown => {
    return getNestedValue(translations[locale], key);
  }, [locale]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = useMemo(() => ({ locale, setLocale, t, tt }), [locale, setLocale, t, tt]);

  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
};

export function useTranslate() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useTranslate must be used within I18nProvider");
  }
  return ctx;
}
