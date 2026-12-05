import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react';
import { TRANSLATIONS, type AppLanguage, type TranslationDictionary } from './translations';

interface I18nContextValue {
  language: AppLanguage;
  t: TranslationDictionary;
  setLanguage: (lang: AppLanguage) => void;
  toggleLanguage: () => void;
}

const I18nContext = createContext<I18nContextValue>({
  language: 'es',
  t: TRANSLATIONS.es,
  setLanguage: () => {},
  toggleLanguage: () => {},
});

interface I18nProviderProps {
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  children: ReactNode;
}

export function I18nProvider({ language, onChangeLanguage, children }: I18nProviderProps) {
  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  const toggleLanguage = useCallback(() => {
    onChangeLanguage(language === 'es' ? 'en' : 'es');
  }, [language, onChangeLanguage]);

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      t: TRANSLATIONS[language],
      setLanguage: onChangeLanguage,
      toggleLanguage,
    }),
    [language, onChangeLanguage, toggleLanguage],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
