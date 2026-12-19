import { useTranslation } from 'react-i18next';
import { loadLanguage } from '@/i18n';

/** Español o inglés. El inglés se descarga antes de cambiar. */
export default function LanguageSelector() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith('en') ? 'en' : 'es';
  const pick = async (next: 'es' | 'en') => {
    await loadLanguage(next).catch(() => { /* sin red: i18next tira del español */ });
    await i18n.changeLanguage(next);
  };
  return (
    <div className="ap-chips" role="group" aria-label={t('ap_language')} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
      <button type="button" aria-pressed={lang === 'es'} onClick={() => pick('es')}>Español</button>
      <button type="button" aria-pressed={lang === 'en'} onClick={() => pick('en')}>English</button>
    </div>
  );
}
