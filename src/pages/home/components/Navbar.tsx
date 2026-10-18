import { Button, Modal } from '@/design-system';
import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { isAdminEmail } from '@/lib/admin';
import LanguageSelector from '@/components/feature/LanguageSelector';
import NotificationBell from '@/components/feature/NotificationBell';
import RankdLogo from '@/components/base/RankdLogo';

type NavLink = { label?: string; labelKey?: string; href: string; isAnchor: boolean };
type MobileLink = { labelKey: string; href: string; icon: string };

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, profile, signOut, isViewingAs } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);


  const isHobby = profile?.athlete_mode === 'hobby';
  const isFighter = profile?.user_type === 'fighter';
  // En modo vista se ocultan los accesos de administración: si no, estarías
  // revisando la experiencia de un peleador con un escudo de admin al lado.
  const isAdmin = isAdminEmail(user?.email) && !isViewingAs;

  // ── Navegación de ESCRITORIO: diferenciada por rol, minimalista ──
  // En escritorio el espacio manda: cada rol ve solo lo esencial.
  // El menú móvil (más abajo) sí es un mapa completo del sitio.
  const role: 'visitor' | 'fighter_hobby' | 'fighter_pro' | 'org' | 'brand' = !user
    ? 'visitor'
    : isFighter
      ? (isHobby ? 'fighter_hobby' : 'fighter_pro')
      : profile?.user_type === 'brand'
        ? 'brand'
        : 'org'; // promoter, gym, manager

  // R12-T12: menú de escritorio ajustado por rol para que cada perfil vea
  // solo lo suyo. "Crear cuenta" (visitante) y el acceso al panel (roles con
  // sesión) viven en los botones de la derecha, no en esta lista.
  const NAV_BY_ROLE: Record<typeof role, NavLink[]> = {
    visitor: [
      { labelKey: 'nav_directory', href: '/fighters', isAnchor: false },
      { labelKey: 'nav_events', href: '/eventos', isAnchor: false },
      { labelKey: 'nav_news', href: '/noticias', isAnchor: false },
      { labelKey: 'nav_brands', href: '/brands', isAnchor: false },
      { labelKey: 'nav_opportunities', href: '/opportunities', isAnchor: false },
    ],
    // El aficionado no compite: se deja fuera Oportunidades a propósito.
    fighter_hobby: [
      { labelKey: 'nav_my_corner', href: '/mi-esquina', isAnchor: false },
      { labelKey: 'nav_events', href: '/eventos', isAnchor: false },
      { labelKey: 'nav_brands', href: '/brands', isAnchor: false },
      { labelKey: 'nav_news', href: '/noticias', isAnchor: false },
      { labelKey: 'nav_messages', href: '/dashboard?tab=messages', isAnchor: false },
    ],
    fighter_pro: [
      { labelKey: 'nav_my_corner', href: '/mi-esquina', isAnchor: false },
      { labelKey: 'nav_opportunities', href: '/opportunities', isAnchor: false },
      { labelKey: 'nav_events', href: '/eventos', isAnchor: false },
      { labelKey: 'nav_brands', href: '/brands', isAnchor: false },
      { labelKey: 'nav_news', href: '/noticias', isAnchor: false },
      { labelKey: 'nav_messages', href: '/dashboard?tab=messages', isAnchor: false },
    ],
    org: [
      { labelKey: 'nav_events', href: '/eventos', isAnchor: false },
      { labelKey: 'nav_directory', href: '/fighters', isAnchor: false },
      { labelKey: 'nav_brands', href: '/brands', isAnchor: false },
      { labelKey: 'nav_opportunities', href: '/opportunities', isAnchor: false },
      { labelKey: 'nav_news', href: '/noticias', isAnchor: false },
      { labelKey: 'nav_messages', href: '/dashboard?tab=messages', isAnchor: false },
    ],
    brand: [
      { labelKey: 'nav_directory', href: '/fighters', isAnchor: false },
      { labelKey: 'nav_promoters', href: '/promotoras', isAnchor: false },
      { labelKey: 'nav_events', href: '/eventos', isAnchor: false },
      { labelKey: 'nav_opportunities', href: '/opportunities', isAnchor: false },
      { labelKey: 'nav_news', href: '/noticias', isAnchor: false },
      { labelKey: 'nav_messages', href: '/dashboard?tab=messages', isAnchor: false },
    ],
  };
  const hasTeamWorkspace = profile?.user_type === 'coach' || profile?.user_type === 'gym';
  const navLinks = hasTeamWorkspace
    ? [{ labelKey: 'daily_workspace', href: '/club', isAnchor: false }, ...NAV_BY_ROLE[role].filter(link => link.href !== '/noticias')]
    : NAV_BY_ROLE[role];

  // ── Navegación MÓVIL: MISMA lógica por rol que el escritorio ──
  // Antes el móvil mostraba una lista fija para todos (con "Cómo funciona" y
  // "Oportunidades" a cualquiera). Ahora deriva de NAV_BY_ROLE para que cada
  // perfil vea solo lo suyo. Los mensajes viven en la sección "Tu cuenta".
  const NAV_ICON: Record<string, string> = {
    '/beta': 'ri-home-5-line',
    '/club': 'ri-team-line',
    '/mi-esquina': 'ri-boxing-line',
    '/esquina': 'ri-boxing-line',
    '/fighters': 'ri-group-line',
    '/opportunities': 'ri-megaphone-line',
    '/eventos': 'ri-calendar-event-line',
    '/promotoras': 'ri-trophy-line',
    '/brands': 'ri-store-2-line',
    '/noticias': 'ri-newspaper-line',
    '/tienda': 'ri-shopping-bag-3-line',
    '/como-funciona': 'ri-compass-3-line',
  };
  const exploreLinks: MobileLink[] = navLinks
    // El logo ya lleva al inicio y los mensajes están en "Tu cuenta": fuera de aquí.
    .filter((l) => l.href !== '/beta' && l.href !== '/dashboard?tab=messages' && l.labelKey)
    .map((l) => ({ labelKey: l.labelKey!, href: l.href, icon: NAV_ICON[l.href] || 'ri-arrow-right-line' }));
  // Mi Esquina siempre visible en el mapa del sitio: los peleadores ya la
  // tienen entre sus navLinks; para el resto de roles (org, brand) y para
  // visitantes se inyecta aquí. Sin sesión, la propia página muestra un
  // preview borroso con overlay de login (ver mi-esquina/page.tsx), así
  // que aquí el enlace se comporta como cualquier otro.
  if (!exploreLinks.some((l) => l.href === '/mi-esquina')) {
    exploreLinks.push({
      labelKey: 'nav_my_corner',
      href: '/mi-esquina',
      icon: NAV_ICON['/mi-esquina'],
    });
  }
  // Extras solo para visitantes: tienda pública y la guía de "Cómo funciona".
  if (role === 'visitor') {
    exploreLinks.push(
      { labelKey: 'nav_promoters', href: '/promotoras', icon: NAV_ICON['/promotoras'] },
      { labelKey: 'nav_store', href: '/tienda', icon: NAV_ICON['/tienda'] },
      { labelKey: 'nav_how_it_works', href: '/como-funciona', icon: NAV_ICON['/como-funciona'] },
    );
  }

  const accountLinks: MobileLink[] = user && profile
    ? [
        // El aficionado vive en Mi Esquina; el resto tiene su panel de gestión.
        ...(!isHobby ? [{ labelKey: 'nav_my_panel', href: '/dashboard', icon: 'ri-dashboard-line' }] : []),
        { labelKey: 'nav_messages', href: '/dashboard?tab=messages', icon: 'ri-message-3-line' },
        ...(isAdmin ? [{ labelKey: 'nav_admin', href: '/admin', icon: 'ri-shield-star-line' }] : []),
      ]
    : [];

  const handleNav = (href: string) => {
    setMenuOpen(false);
    if (href.startsWith('#')) {
      const el = document.querySelector(href);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      } else {
        // El ancla no existe en esta página: vamos al home y hacemos scroll allí.
        navigate('/beta');
        setTimeout(() => document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' }), 350);
      }
    } else {
      navigate(href);
    }
  };

  const current = (href: string) => location.pathname === href.split('?')[0] && (!href.includes('?') || location.search === '?' + href.split('?')[1]);
  return <>
    <nav className="rk-public-nav" data-scrolled={scrolled || undefined} aria-label={t('ui_navigation')}>
      <div className="rk-public-nav-inner">
        <a className="rk-skip-link" href="#main-content" onClick={(event) => {
          const main = document.querySelector('main');
          if (main) { event.preventDefault(); main.tabIndex = -1; main.focus(); }
        }}>{t('ui_skip')}</a>
        <a href="/beta" onClick={event => { event.preventDefault(); handleNav('/beta'); }} aria-label="RANKD" className="shrink-0 rk-ds-focus-ring"><RankdLogo size={30} /></a>
        <div className="rk-public-nav-desktop">
          {navLinks.map(link => <a key={link.href} href={link.href} aria-current={current(link.href) ? 'page' : undefined}
            className="rk-public-nav-link rk-ds-focus-ring" onClick={event => { event.preventDefault(); handleNav(link.href); }}>{link.labelKey ? t(link.labelKey) : link.label}</a>)}
        </div>
        <div className="rk-public-nav-desktop gap-2">
          <LanguageSelector dark />
          {user && profile ? <>
            {isAdmin && <Button variant="ghost" onClick={() => navigate('/admin')} aria-label={t('nav_admin')} iconLeft="ri-shield-star-line" />}
            <NotificationBell userId={user.id} />
            <Button variant="secondary" onClick={() => navigate(isHobby ? '/mi-esquina' : '/dashboard')}>
              {profile.avatar_url ? <img src={profile.avatar_url} alt="" className="w-6 h-6 rounded-full object-cover" /> : <span className="rk-nav-avatar">{(profile.full_name || 'U')[0].toUpperCase()}</span>}
              {t('nav_my_profile')}
            </Button>
            <Button variant="ghost" onClick={() => signOut()} aria-label={t('nav_sign_out')} iconLeft="ri-logout-box-r-line" />
          </> : <>
            <Button variant="ghost" onClick={() => navigate('/auth')}>{t('nav_sign_in')}</Button>
            <Button onClick={() => navigate('/auth')}>{t('nav_create_account')}</Button>
          </>}
        </div>
        <div className="rk-public-nav-mobile">
          {user && profile && <NotificationBell userId={user.id} />}
          <Button variant="secondary" aria-haspopup="dialog" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)} iconLeft="ri-menu-3-line">{t('nav_menu')}</Button>
        </div>
      </div>
    </nav>
    <Modal open={menuOpen} onClose={() => setMenuOpen(false)} title={t('nav_menu')}>
      <nav aria-label={t('nav_section_explore')} className="flex flex-col gap-1">
        {exploreLinks.map(link => <a key={link.href} href={link.href} className="rk-menu-link rk-ds-focus-ring" aria-current={current(link.href) ? 'page' : undefined}
          onClick={event => { event.preventDefault(); handleNav(link.href); }}><i className={link.icon} aria-hidden="true" />{t(link.labelKey)}<i className="ri-arrow-right-up-line ml-auto" aria-hidden="true" /></a>)}
      </nav>
      {accountLinks.length > 0 && <nav aria-label={t('nav_section_account')} className="border-t border-white/10 mt-4 pt-4 flex flex-col gap-1">
        {accountLinks.map(link => <a key={link.href} href={link.href} className="rk-menu-link rk-ds-focus-ring" onClick={event => { event.preventDefault(); handleNav(link.href); }}><i className={link.icon} aria-hidden="true" />{t(link.labelKey)}</a>)}
      </nav>}
      <div className="mt-5 pt-5 border-t border-white/10 flex flex-col gap-3">
        <LanguageSelector dark />
        {user && profile ? <>
          <Button fullWidth onClick={() => handleNav(isHobby ? '/mi-esquina' : '/dashboard')}>{t('nav_my_profile')}</Button>
          <Button fullWidth variant="ghost" onClick={() => { signOut(); setMenuOpen(false); }}>{t('nav_sign_out')}</Button>
        </> : <>
          <Button fullWidth onClick={() => handleNav('/auth')}>{t('nav_create_account')}</Button>
          <Button fullWidth variant="ghost" onClick={() => handleNav('/auth')}>{t('nav_sign_in')}</Button>
        </>}
      </div>
    </Modal>
  </>;
}
