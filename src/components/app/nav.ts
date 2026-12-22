import type { Profile } from '@/lib/supabase';

// ════════════════════════════════════════════════════════════════
// La navegación de cada cuenta, en un solo sitio. La usan la barra de abajo
// (móvil) y la columna de la izquierda (ordenador). Cinco sitios como máximo.
// ════════════════════════════════════════════════════════════════

export interface NavItem {
  id: string;
  labelKey: string;
  icon: string;
  iconOn: string;
  /** A dónde lleva. Sin `to`, es el botón de registrar. */
  to?: string;
}

/** Lo que se mide: los apartados de Progreso. Caben los cuatro sin deslizar. */
export const TRACK = ['peso', 'fuerza', 'actividad', 'nutricion'] as const;
export type TrackId = (typeof TRACK)[number];
const LAST_TRACK = 'rk_progreso';

export function lastTrack(): TrackId {
  let v: string | null = null;
  try { v = localStorage.getItem(LAST_TRACK); } catch { /* sin almacenamiento */ }
  return (TRACK as readonly string[]).includes(v || '') ? (v as TrackId) : 'peso';
}
export function rememberTrack(id: TrackId) {
  try { localStorage.setItem(LAST_TRACK, id); } catch { /* sin almacenamiento */ }
}

const it = (id: string, labelKey: string, icon: string, to?: string): NavItem =>
  ({ id, labelKey, icon: `ri-${icon}-line`, iconOn: `ri-${icon}-fill`, to });

/** Ruta del panel de cada cuenta (donde viven Perfil, Mensajes y Ajustes). */
export function panelOf(p: Pick<Profile, 'user_type'>): string {
  switch (p.user_type) {
    case 'fighter': return '/dashboard/fighter';
    case 'brand': return '/dashboard/brand';
    case 'coach': return '/club';
    default: return '/dashboard/org';
  }
}
/** Una pantalla concreta dentro del panel de la cuenta. */
export function panelTab(p: Pick<Profile, 'user_type'>, tab: string): string {
  return `${panelOf(p)}?tab=${tab}`;
}
/** El Ring de quien compite: combates, sparring y libreta. Vive con su récord, en el Perfil. */
export const ringPath = (ver: 'combates' | 'sparring' | 'notas' = 'combates', nuevo = false) => `/dashboard/fighter?tab=ring&ver=${ver}${nuevo ? '&nuevo=1' : ''}`;
/** El primer sitio de la barra: a donde lleva el logo. */
export function homeOf(p: Pick<Profile, 'user_type'>): string {
  return p.user_type === 'fighter' ? '/mi-esquina' : panelOf(p);
}

export function navFor(p: Profile): NavItem[] {
  const me = it('perfil', 'ap_nav_profile', 'user', panelTab(p, 'perfil'));
  if (p.user_type === 'fighter') {
    return [
      it('hoy', 'ap_nav_today', 'boxing', '/mi-esquina'),
      it('agenda', 'ap_nav_agenda', 'calendar', '/mi-esquina?s=agenda'),
      { id: 'registrar', labelKey: 'ap_nav_log', icon: 'ri-add-line', iconOn: 'ri-add-line' },
      it('progreso', 'ap_nav_progress', 'bar-chart-2', `/mi-esquina?s=${lastTrack()}`),
      me,
    ];
  }
  const t = (tab: string) => panelTab(p, tab);
  if (p.user_type === 'coach') {
    return [
      it('inicio', 'ap_nav_home', 'home-5', '/club'),
      it('plan', 'ap_nav_plan', 'calendar', t('plan')),
      it('roster', 'ap_nav_group', 'group', t('roster')),
      it('timer', 'ap_nav_timer', 'timer', '/mi-esquina/timer'),
      me,
    ];
  }
  const home = it('overview', 'ap_nav_home', 'home-5', panelOf(p));
  const fighters = it('fighters', 'ap_nav_fighters', 'group', t('fighters'));
  if (p.user_type === 'brand') {
    return [
      home,
      it('catalogo', 'ap_nav_catalog', 'store-2', t('catalogo')),
      it('sponsorships', 'ap_nav_sponsor', 'hand-coin', t('sponsorships')),
      it('talent', 'ap_nav_fighters', 'group', t('talent')),
      me,
    ];
  }
  const offers = it('opportunities', 'ap_nav_offers', 'megaphone', t('opportunities'));
  const second = p.user_type === 'gym'
    ? it('club', 'ap_nav_club', 'building-4', '/club')
    : p.user_type === 'promoter'
      ? it('events', 'ap_nav_events', 'calendar-event', t('events'))
      : it('applicants', 'ap_nav_candidates', 'user-received', t('applicants'));
  return p.user_type === 'manager' ? [home, offers, second, fighters, me] : [home, second, offers, fighters, me];
}

/** Qué sitio de la barra está encendido según la dirección. */
export function activeNav(p: Profile, pathname: string, search: string): string | null {
  const q = new URLSearchParams(search);
  const ids = navFor(p).map((n) => n.id);
  if (p.user_type === 'fighter') {
    if (pathname.startsWith('/mi-esquina')) {
      const s = q.get('s') || '';
      if (s === 'agenda') return 'agenda';
      return (TRACK as readonly string[]).includes(s) ? 'progreso' : 'hoy';
    }
    return 'perfil';
  }
  if (pathname === '/club') {
    if (p.user_type === 'gym') return 'club';
    const tab = q.get('tab') || 'inicio';
    return ids.includes(tab) ? tab : 'perfil';
  }
  if (pathname.startsWith('/dashboard')) {
    const tab = q.get('tab') || 'overview';
    if (tab === 'products' || tab === 'services' || tab === 'metrics') return 'catalogo';
    if (tab === 'applicants' && !ids.includes('applicants')) return 'opportunities';
    if (tab === 'events' && !ids.includes('events')) return 'sponsorships';
    return ids.includes(tab) ? tab : 'perfil';
  }
  return 'perfil';
}
