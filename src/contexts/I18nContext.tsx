import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { translations, Translations } from '../i18n/translations.ts';
import { InterfaceLanguage } from '../types/user.ts';

interface I18nContextValue {
  language: InterfaceLanguage;
  setLanguage: (lang: InterfaceLanguage) => void;
  t: Translations;
}

const I18nContext = createContext<I18nContextValue | null>(null);
const STORAGE_KEY = 'inenglish_lang';

function getInitialLanguage(): InterfaceLanguage {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'pt' || saved === 'en' || saved === 'es') return saved;
  } catch {
    // ignore storage errors
  }
  const browser = (navigator.language || 'pt').slice(0, 2).toLowerCase();
  if (browser === 'en') return 'en';
  if (browser === 'es') return 'es';
  return 'pt';
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<InterfaceLanguage>(getInitialLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // ignore storage errors
    }
  }, [language]);

  const setLanguage = useCallback((lang: InterfaceLanguage) => {
    setLanguageState(lang);
  }, []);

  return (
    <I18nContext.Provider value={{ language, setLanguage, t: translations[language] }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useI18n must be used inside I18nProvider');
  }
  return ctx;
}
