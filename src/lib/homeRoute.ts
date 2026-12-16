import { isAdminEmail } from '@/lib/admin';

/**
 * Pantalla de inicio de cada cuenta ya creada: la misma a la que lleva el
 * login (routeByProfile en src/pages/auth/page.tsx). Si cambia allí, cambia aquí.
 */
export function homeRouteFor(
  userType: string | null | undefined,
  athleteMode: string | null | undefined,
  email: string | null | undefined,
): string {
  if (isAdminEmail(email)) return '/admin';
  if (userType === 'fighter' && athleteMode === 'hobby') return '/mi-esquina';
  switch (userType) {
    case 'coach': return '/club';
    case 'fighter': return '/dashboard/fighter';
    case 'brand': return '/dashboard/brand';
    case 'promoter':
    case 'gym':
    case 'manager': return '/dashboard/org';
    default: return '/dashboard';
  }
}
