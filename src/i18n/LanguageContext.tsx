import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import type { CategoryId } from '../types/finance'
import {
  CATEGORY_LABELS,
  TRANSLATIONS,
  type Language,
  type TranslationDict,
} from './translations'

const LANG_STORAGE_KEY = 'tungpom_language_v1'

function detectInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY)
    if (saved === 'th' || saved === 'en') {
      return saved
    }
  } catch {
    // Ignore storage read error and fall back to browser detection
  }

  if (typeof navigator !== 'undefined') {
    const browserLang = (navigator.language || navigator.languages?.[0] || '').toLowerCase()
    if (browserLang.startsWith('th')) {
      return 'th'
    }
  }

  return 'en'
}

interface LanguageContextValue {
  lang: Language
  setLanguage: (next: Language) => void
  toggleLanguage: () => void
  t: TranslationDict
  getCategoryLabel: (id: CategoryId) => string
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(detectInitialLanguage)

  const setLanguage = useCallback((next: Language) => {
    setLangState(next)
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next)
    } catch {
      // Ignore storage quota error
    }
  }, [])

  const toggleLanguage = useCallback(() => {
    setLangState((prev) => {
      const next: Language = prev === 'th' ? 'en' : 'th'
      try {
        localStorage.setItem(LANG_STORAGE_KEY, next)
      } catch {
        // Ignore storage quota error
      }
      return next
    })
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = TRANSLATIONS[lang].app.pageTitle
  }, [lang])

  const getCategoryLabel = useCallback(
    (id: CategoryId) => CATEGORY_LABELS[lang][id] ?? TRANSLATIONS[lang].common.other,
    [lang],
  )

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLanguage,
      toggleLanguage,
      t: TRANSLATIONS[lang],
      getCategoryLabel,
    }),
    [lang, setLanguage, toggleLanguage, getCategoryLabel],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext)
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return ctx
}
