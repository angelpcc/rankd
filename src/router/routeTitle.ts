import type { TFunction } from 'i18next';

/**
 * Título de pestaña por defecto según la ruta.
 *
 * Las páginas con `useSEO` ponen el suyo; las demás (login, paneles, legales…)
 * no ponían ninguno y se quedaban con el de la página anterior: el 404 se
 * llamaba "Mi Esquina — Tu diario de entrenamiento". AppRoutes aplica este
 * en cada cambio de ruta, ANTES de que la página monte, así que quien tiene
 * título propio lo sigue pisando.
 */
export function defaultTitleFor(pathname: string, t: TFunction): string {
  const page = (key: string) => `${t(key)} | RANKD`;
  if (pathname.startsWith('/auth')) return page('title_auth');
  if (pathname.startsWith('/registro')) return page('title_register');
  if (pathname.startsWith('/onboarding')) return page('title_onboarding');
  if (pathname.startsWith('/dashboard')) return page('title_dashboard');
  if (pathname.startsWith('/admin')) return page('title_admin');
  if (pathname.startsWith('/terms')) return page('title_terms');
  if (pathname.startsWith('/privacy') || pathname.startsWith('/privacidad')) return page('title_privacy');
  if (pathname.startsWith('/aviso-legal')) return page('title_legal');
  return t('title_default');
}
