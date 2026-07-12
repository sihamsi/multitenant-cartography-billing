import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import frTranslation from '../../public/locales/fr.json';

// French-only dashboard. We force 'fr' regardless of any previously stored
// language (the multi-language switcher was removed).
export type SupportedLang = 'fr';

// Clear any stale language preference from the old switcher (e.g. 'en').
try {
  localStorage.removeItem('carto-lang');
} catch {
  /* ignore (private mode, etc.) */
}

i18n
  .use(initReactI18next)
  .init({
    resources: {
      fr: { translation: frTranslation },
    },
    lng: 'fr',
    fallbackLng: 'fr',
    interpolation: { escapeValue: false },
    react: { useSuspense: false },
  });

document.documentElement.dir = 'ltr';
document.documentElement.lang = 'fr';

/** Kept for API compatibility — the app is French-only, so this is a no-op. */
export async function changeLanguage(_lang: SupportedLang) {
  await i18n.changeLanguage('fr');
}

export default i18n;
