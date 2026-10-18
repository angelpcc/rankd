import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Button } from '@/design-system';
import { useAuth } from '@/hooks/useAuth';
import '@/design-system/refinement.css';

export default function Hero() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, profile } = useAuth();
  const team = profile?.user_type === 'coach' || profile?.user_type === 'gym';
  const personal = profile?.user_type === 'fighter';
  const destination = !user ? '/auth' : team ? '/club' : personal ? '/mi-esquina' : '/dashboard';
  const actionKey = !user ? 'rf_create_profile' : team ? 'daily_workspace' : personal ? 'nav_my_corner' : 'nav_my_panel';
  const paths = [
    { title: 'rf_path_train', description: 'rf_path_train_description', route: personal ? '/mi-esquina' : team ? '/club' : '/esquina', icon: 'ri-boxing-line' },
    { title: 'rf_path_connect', description: 'rf_path_connect_description', route: '/fighters', icon: 'ri-team-line' },
    { title: 'rf_path_discover', description: 'rf_path_discover_description', route: '/opportunities', icon: 'ri-arrow-right-up-line' },
  ];
  return <section className="rk-editorial-hero" aria-labelledby="hero-title">
    <div className="rk-editorial-layout">
      <div className="rk-editorial-copy">
        <p className="rk-beta-label"><span aria-hidden />{t('rf_beta')}</p>
        <h1 id="hero-title">{t('rf_hero_first')}<br /><span>{t('rf_hero_second')}</span><br />{t('rf_hero_third')}</h1>
        <p className="rk-editorial-description">{t('rf_hero_description')}</p>
        <div className="rk-editorial-actions">
          <Button size="lg" iconRight="ri-arrow-right-line" onClick={() => navigate(destination)}>{t(actionKey)}</Button>
          <a href="#how-it-works" className="rk-text-link">{t('nav_how_it_works')}<i className="ri-arrow-down-line" aria-hidden /></a>
        </div>
        <p className="rk-editorial-note">{t('rf_beta_note')}</p>
      </div>
      <div className="rk-editorial-visual">
        <img src="/images/hero.webp" alt="" fetchPriority="high" />
        <div className="rk-editorial-photo-note"><span>RANKD / 01</span><strong>{t('rf_photo_note')}</strong></div>
        <span className="rk-editorial-edge" aria-hidden>RANKD</span>
      </div>
    </div>
    <nav className="rk-editorial-paths" aria-label={t('rf_explore_rankd')}>
      {paths.map((item, index) => <a key={item.title} href={item.route} onClick={event => { if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) { event.preventDefault(); navigate(item.route); } }}>
        <span className="rk-editorial-number" aria-hidden>0{index + 1}</span>
        <span><strong>{t(item.title)}</strong><small>{t(item.description)}</small></span>
        <i className={item.icon} aria-hidden />
      </a>)}
    </nav>
  </section>;
}
