import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { homeRouteFor } from '@/lib/homeRoute';
import RouteLoading from '@/router/RouteLoading';

// Puerta de la app: el icono instalado en el móvil (start_url del manifest) y,
// con la sesión iniciada, también la raíz (src/pages/home/HomeEntry.tsx).
//
// Antes el icono abría la Home pública, que está tras "Próximamente": con la
// sesión cerrada no había forma de salir, porque la app instalada no tiene
// barra de direcciones. Ahora abre directamente la app: con sesión, a tu
// espacio; sin ella, al login.
export default function AppEntry() {
  const { user, profile, loading } = useAuth();
  if (loading) return <RouteLoading />;
  if (!user) return <Navigate to="/auth" replace />;
  let pendingInvite: string | null = null;
  try { pendingInvite = localStorage.getItem('rankd_pending_invite'); } catch { /* sin almacenamiento */ }
  if (pendingInvite) return <Navigate to="/unirse" replace />;
  // Sin perfil todavía: el panel ya sabe esperar y explicar qué pasa.
  if (!profile) return <Navigate to="/dashboard" replace />;
  return <Navigate to={homeRouteFor(profile.user_type, user.email)} replace />;
}
