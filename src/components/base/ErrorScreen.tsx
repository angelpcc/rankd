import { useTranslation } from 'react-i18next';
import Button from '@/design-system/components/Button';

export default function ErrorScreen() {
  const { t } = useTranslation();
  return <main className="rk-status-page" role="alert">
    <div className="rk-status-panel">
      <span className="rk-eyebrow">RANKD</span>
      <h1>{t('ui_error_title')}</h1><p>{t('ui_error_description')}</p>
      <div className="rk-status-actions">
        <Button onClick={() => window.location.reload()} iconLeft="ri-refresh-line">{t('ui_reload')}</Button>
        <a className="inline-flex items-center px-4 min-h-11 rk-ds-focus-ring" href={import.meta.env.BASE_URL}>{t('nav_home')}</a>
      </div>
    </div>
  </main>;
}
