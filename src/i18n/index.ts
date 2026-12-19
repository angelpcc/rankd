import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import messages, { loadBundle } from './local/index';

const initDone = i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    // No hardcode lng — let LanguageDetector decide
    fallbackLng: 'es',
    supportedLngs: ['es', 'en'],
    debug: false,
    resources: messages,
    // El inglés llega después (loadLanguage): sin esto i18next daría el
    // idioma por "cargado" con lo que trae `resources` y no esperaría.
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

/**
 * Asegura que los textos de `lang` están cargados. Idempotente.
 * Hay que llamarlo ANTES de `changeLanguage`, para que la pantalla no pinte
 * un instante en español al pasar a inglés.
 */
export async function loadLanguage(lang: string): Promise<void> {
  const base = lang.split('-')[0];
  if (i18n.hasResourceBundle(base, 'translation')) return;
  const bundle = await loadBundle(base);
  if (bundle) i18n.addResourceBundle(base, 'translation', bundle, true, true);
}

/**
 * Se resuelve cuando el idioma detectado al entrar ya tiene sus textos.
 *
 * Se mira `language` (lo detectado), no `resolvedLanguage`: mientras el inglés
 * no está cargado, `resolvedLanguage` dice "es" porque es el único idioma con
 * textos. Tras cargarlo se vuelve a fijar el idioma para que i18next lo use.
 */
export const i18nReady: Promise<void> = initDone
  .then(async () => {
    const lng = i18n.language || 'es';
    if (lng.split('-')[0] === 'es') return;
    await loadLanguage(lng);
    await i18n.changeLanguage(lng);
  })
  .catch(() => { /* sin red: se queda en español, que va incluido */ });

export default i18n;
