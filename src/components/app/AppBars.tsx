import { Suspense, lazy, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { Profile } from '@/lib/supabase';
import AdminJump from '@/components/feature/AdminJump';
import NotificationBell from '@/components/feature/NotificationBell';
import { useUnreadMessages } from '@/hooks/useUnreadMessages';
import type { QuickDestino } from '@/pages/mi-esquina/components/QuickLogSheet';
import { todayISO } from '@/lib/opportunityDate';
import { activeNav, homeOf, navFor, panelTab, ringPath, type NavItem } from './nav';
import { showToast } from './toast';

// Solo se descarga cuando un peleador toca Registrar.
const QuickLogSheet = lazy(() => import('@/pages/mi-esquina/components/QuickLogSheet'));

/** Se ha guardado algo desde el registro rápido: las pantallas releen. */
export const LOGGED_EVENT = 'rk:logged';
/** Cualquier pantalla puede abrir el registro rápido. */
export const OPEN_LOG_EVENT = 'rk:open-log';

/**
 * Las barras de la app, iguales en todas las cuentas y pantallas: arriba logo,
 * mensajes y avisos; abajo (móvil) los cinco sitios de la cuenta. En el
 * ordenador los sitios van en la columna izquierda, o arriba en las páginas
 * públicas (`rail={false}`).
 */
export default function AppBars({ profile, rail = true }: { profile: Profile; rail?: boolean }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [logOpen, setLogOpen] = useState(false);
  const unread = useUnreadMessages(profile.id, pathname + search);
  const items = navFor(profile);
  const active = activeNav(profile, pathname, search);
  const isFighter = profile.user_type === 'fighter';

  useEffect(() => {
    const open = () => setLogOpen(true);
    window.addEventListener(OPEN_LOG_EVENT, open);
    return () => window.removeEventListener(OPEN_LOG_EVENT, open);
  }, []);

  const go = (n: NavItem) => {
    if (!n.to) { setLogOpen(true); return; }
    if (n.to === pathname + search) window.scrollTo({ top: 0 });
    else navigate(n.to);
  };

  const goLog = (d: QuickDestino) => {
    if (d.s === 'timer') navigate('/mi-esquina/timer');
    else if (d.s === 'combos') navigate('/mi-esquina/timer?ver=combinaciones');
    else if (d.s === 'sparring') navigate(ringPath('sparring', true));
    else if (d.s === 'nutricion') navigate('/mi-esquina?s=nutricion&tab=diario');
    else navigate(`/mi-esquina?s=${d.s}&tab=registrar&date=${todayISO()}`);
  };

  const button = (n: NavItem) => {
    const on = active === n.id;
    return (
      <button key={n.id} type="button" onClick={() => go(n)} aria-current={on ? 'page' : undefined}
        className={n.to ? undefined : 'ap-log'}>
        <i aria-hidden className={on ? n.iconOn : n.icon} />
        {t(n.labelKey)}
      </button>
    );
  };

  return (
    <>
      <header className="ap-top">
        <div className="ap-top-in">
          <button type="button" className="ap-logo" aria-label="RANKD" onClick={() => navigate(homeOf(profile))}>
            RAN<span>KD</span>
          </button>
          <nav className="ap-links" aria-label={t('ap_nav_aria')}>{items.map(button)}</nav>
          <AdminJump />
          <button type="button" className="ap-icon" onClick={() => navigate(panelTab(profile, 'messages'))}
            aria-label={unread ? t('ap_messages_unread', { count: unread }) : t('ap_messages')}>
            <i aria-hidden className="ri-chat-3-line" />
            {unread > 0 && <span className="ap-badge">{unread > 9 ? '9+' : unread}</span>}
          </button>
          <NotificationBell userId={profile.id} reminders={isFighter} />
        </div>
      </header>

      {rail && (
        <nav className="ap-rail" aria-label={t('ap_nav_aria')}>
          {items.filter((n) => !n.to).map(button)}
          {items.filter((n) => n.to).map(button)}
        </nav>
      )}

      <nav className="ap-bar" data-bottom-bar aria-label={t('ap_nav_aria')}>{items.map(button)}</nav>

      {isFighter && logOpen && (
        <Suspense fallback={null}>
          <QuickLogSheet open onClose={() => setLogOpen(false)} profile={profile}
            showToast={showToast} onGo={goLog}
            onLogged={() => window.dispatchEvent(new Event(LOGGED_EVENT))} />
        </Suspense>
      )}
    </>
  );
}
