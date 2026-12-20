import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { useSEO } from '@/hooks/useSEO';
import PublicPage from '@/components/app/PublicPage';
import AppTour from '@/components/app/AppTour';
import { ScreenHead } from '@/components/app/ui';

/** Mi Esquina para quien aún no ha entrado: cómo es y cómo empezar. */
export default function EsquinaPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  useSEO({ title: `${t('nav_my_corner')} | RANKD`, description: t('ap_ho_corner') });

  return (
    <PublicPage>
      <ScreenHead title={t('nav_my_corner')} sub={t('ap_ho_corner')} />
      <AppTour />
      <div className="mt-6 space-y-3">
        <button type="button" className="rk-cta w-full" onClick={() => navigate(user ? '/mi-esquina' : '/auth?register=1')}>{t(user ? 'ap_ho_go' : 'btn_create_free')}</button>
        {!user && <button type="button" className="rk-nav-btn w-full" onClick={() => navigate('/auth')}>{t('ap_ho_have')}</button>}
      </div>
    </PublicPage>
  );
}
