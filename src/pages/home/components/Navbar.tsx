import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import AppBars from '@/components/app/AppBars';
import BottomSheet from '@/components/base/BottomSheet';
import LanguageSelector from '@/components/feature/LanguageSelector';
import { Item } from '@/components/app/ui';

// Cabecera de las páginas públicas. Con la sesión iniciada son las MISMAS
// barras que en el resto de la app; sin sesión, logo, Entrar y un menú.

const TOP = [
  { labelKey: 'nav_events', href: '/eventos', icon: 'ri-calendar-event-line' },
  { labelKey: 'nav_news', href: '/noticias', icon: 'ri-newspaper-line' },
  { labelKey: 'nav_brands', href: '/brands', icon: 'ri-store-2-line' },
  { labelKey: 'nav_promoters', href: '/promotoras', icon: 'ri-trophy-line' },
];
const MORE = [
  { labelKey: 'nav_my_corner', href: '/mi-esquina', icon: 'ri-boxing-line' },
  { labelKey: 'nav_directory', href: '/fighters', icon: 'ri-group-line' },
];

export default function Navbar() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const [menu, setMenu] = useState(false);
  const signedIn = !!(user && profile);

  // Deja sitio para la barra de abajo en las páginas que no usan AppShell.
  useEffect(() => {
    document.body.classList.toggle('ap-has-bar', signedIn);
    return () => document.body.classList.remove('ap-has-bar');
  }, [signedIn]);

  if (signedIn && profile) return <AppBars profile={profile} rail={false} />;

  const go = (href: string) => { setMenu(false); navigate(href); };

  return (
    <>
      <header className="ap-top">
        <div className="ap-top-in">
          <button type="button" className="ap-logo" aria-label="RANKD" onClick={() => go('/beta')}>RAN<span>KD</span></button>
          <nav className="ap-links" aria-label={t('ap_nav_aria')}>
            {TOP.map((l) => <button key={l.href} type="button" aria-current={pathname === l.href ? 'page' : undefined} onClick={() => go(l.href)}>{t(l.labelKey)}</button>)}
          </nav>
          <button type="button" className="rk-nav-btn" onClick={() => go('/auth')}>{t('nav_sign_in')}</button>
          <button type="button" className="ap-icon" aria-label={t('nav_menu')} onClick={() => setMenu(true)}><i aria-hidden className="ri-menu-line" /></button>
        </div>
      </header>

      <BottomSheet open={menu} onClose={() => setMenu(false)} title={t('nav_menu')}
        footer={<button type="button" className="rk-cta w-full" onClick={() => go('/auth?register=1')}>{t('nav_create_account')}</button>}>
        <div className="ap-list ap-list--raised">
          {[...MORE, ...TOP].map((l) => <Item key={l.href} icon={l.icon} label={t(l.labelKey)} onClick={() => go(l.href)} />)}
          <Item icon="ri-compass-3-line" label={t('nav_how_it_works')} onClick={() => go('/como-funciona')} />
        </div>
        <div className="mt-4"><LanguageSelector /></div>
      </BottomSheet>
    </>
  );
}
