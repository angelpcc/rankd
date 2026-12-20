import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import PublicPage from '@/components/app/PublicPage';
import { Empty } from '@/components/app/ui';

export default function NotFound() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  useEffect(() => { document.title = `${t('title_not_found')} | RANKD`; }, [t]);

  return (
    <PublicPage>
      <Empty icon="ri-compass-discover-line" title={t('nf_title')} text={t('ap_nf_text')} action={t('ap_nf_home')} onAction={() => navigate(user ? '/app' : '/beta')} />
    </PublicPage>
  );
}
