import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { useSEO } from '@/hooks/useSEO';
import PublicPage from '@/components/app/PublicPage';
import RolePaths, { type Role } from '@/components/app/RolePaths';
import { BlockHead, Item, ScreenHead } from '@/components/app/ui';

// Se puede enlazar a un tipo de cuenta: /como-funciona?role=promoter
const FROM: Record<string, Role> = { fighter: 'fighter', hobby: 'hobby', fan: 'hobby', gym: 'gym', coach: 'gym', org: 'promoter', promoter: 'promoter', brand: 'brand' };

export default function ComoFuncionaPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [params] = useSearchParams();
  useSEO({ title: `${t('nav_how_it_works')} | RANKD`, description: t('ap_ro_seo') });

  return (
    <PublicPage>
      <ScreenHead title={t('nav_how_it_works')} sub={t('ap_ro_sub')} />
      <RolePaths start={FROM[params.get('role') || ''] || 'fighter'} />
      {!user && <button type="button" className="rk-cta w-full mt-6" onClick={() => navigate('/auth?register=1')}>{t('btn_create_free')}</button>}

      <BlockHead title={t('ap_ro_look')} />
      <div className="ap-list">
        <Item icon="ri-calendar-event-line" label={t('ap_nav_events')} onClick={() => navigate('/eventos')} />
        <Item icon="ri-group-line" label={t('ap_nav_fighters')} onClick={() => navigate('/fighters')} />
        <Item icon="ri-megaphone-line" label={t('dash_tab_opportunities')} onClick={() => navigate('/opportunities')} />
      </div>
    </PublicPage>
  );
}
