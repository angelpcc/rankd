import i18n from 'i18next';
import type { BackendModule } from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import messages from './local/index';

const languageBackend: BackendModule = {
  type: 'backend',
  init() {},
  read(language, _namespace, callback) {
    if (language !== 'en') { callback(null, {}); return; }
    import('./local/english').then(module => callback(null, module.default))
      .catch(error => callback(error, false));
  },
};

i18n
  .use(languageBackend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    // No hardcode lng — let LanguageDetector decide
    fallbackLng: 'es',
    supportedLngs: ['es', 'en'],
    debug: false,
    resources: messages,
    partialBundledLanguages: true,
    interpolation: {
      escapeValue: false,
    },
    detection: {
      // Order of detection: localStorage first (manual override), then browser language
      order: ['localStorage', 'navigator'],
      lookupLocalStorage: 'rankd_lang',
      caches: ['localStorage'],
    },
  });

export default i18n;
