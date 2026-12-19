import { useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { isViewingAs } from '@/lib/viewAs';
import { PageLoading } from '@/components/app/AppShell';
import { panelOf } from '@/components/app/nav';
import FighterDashboard from './components/FighterDashboard';
import OrgDashboard from './components/OrgDashboard';
import BrandDashboard from './components/BrandDashboard';

export default function DashboardPage() {
  const { user, profile, loading, refetchProfile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();
  const [profileTimeout, setProfileTimeout] = useState(false);

  useEffect(() => {
    // En modo "Ver como" el admin ya está autenticado; nunca lo mandamos a
    // login aunque su sesión real tarde un instante en rehidratarse.
    if (!loading && !user && !isViewingAs()) {
      navigate('/auth');
      return;
    }
    // If user lands on /dashboard (no subroute), redirect to the correct one
    if (!loading && profile && location.pathname === '/dashboard') {
      navigate(panelOf(profile) + location.search, { replace: true });
    }
    // Un entrenador no tiene panel de organización: su sitio es el espacio de club.
    if (!loading && profile && profile.user_type === 'coach' && location.pathname.startsWith('/dashboard')) {
      navigate('/club' + location.search, { replace: true });
    }
  }, [user, profile, loading, navigate, location.pathname, location.search]);

  // If profile is still null after loading, show timeout message after 8s
  useEffect(() => {
    if (!loading && user && !profile) {
      const t = setTimeout(() => setProfileTimeout(true), 8000);
      return () => clearTimeout(t);
    }
  }, [loading, user, profile]);

  if (loading || (!profile && !profileTimeout)) return <PageLoading />;

  if (!profile) {
    return (
      <div className="ap">
        <div className="ap-main">
          <div className="ap-empty">
            <i aria-hidden className="ri-user-settings-line" />
            <h3>{t('dash_profile_not_found')}</h3>
            <p>{t('dash_profile_not_found_desc')}</p>
            <button type="button" className="rk-cta w-full" onClick={() => { setProfileTimeout(false); void refetchProfile?.(); }}>{t('dash_retry')}</button>
            <button type="button" className="ap-more mt-3" onClick={() => navigate('/auth')}>{t('dash_back_login')}</button>
          </div>
        </div>
      </div>
    );
  }

  const userType = profile.user_type;

  if (userType === 'fighter') return <FighterDashboard profile={profile} />;
  if (userType === 'brand') return <BrandDashboard profile={profile} />;
  return <OrgDashboard profile={profile} />;
}
