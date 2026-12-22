import { isAdminEmail } from '@/lib/admin';

/**
 * Lo primero que ve cada cuenta al abrir la app con la sesión iniciada. Quien
 * entrena o compite, Hoy; también el administrador si su cuenta es de peleador
 * (al panel se llega con el escudo de la barra de arriba).
 */
export function homeRouteFor(
  userType: string | null | undefined,
  email: string | null | undefined,
): string {
  if (userType === 'fighter') return '/mi-esquina';
  if (isAdminEmail(email)) return '/admin';
  switch (userType) {
    case 'coach': return '/club';
    case 'brand': return '/dashboard/brand';
    case 'promoter':
    case 'gym':
    case 'manager': return '/dashboard/org';
    default: return '/dashboard';
  }
}
