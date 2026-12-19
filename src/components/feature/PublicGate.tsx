import { type ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { isInstalledApp, isPreviewUnlocked } from '@/lib/previewGate';
import ComingSoonPage from '@/pages/coming-soon/page';
import RouteLoading from '@/router/RouteLoading';

// ── Puerta pública ──
//
// RANKD todavía no está lanzada. Las rutas de contenido (Home y directorios)
// van envueltas en <PublicGate>: un visitante cualquiera ve "Próximamente".
// Se abre de dos formas, sin contraseña:
//   1. Visitando una vez la ruta no enlazada de PreviewEntry (/vista-previa-rk28),
//      que deja una marca en localStorage — el punto de entrada para revisar/
//      grabar la app (ver ACCESO_DEMO.md).
//   2. Teniendo sesión iniciada. Al iniciarla, useAuth deja además la marca
//      del punto 1, así que ese dispositivo no se queda fuera al cerrarla.
//
// Rutas que NO se cierran aquí: /auth, /registro, /onboarding, /dashboard,
// /mi-esquina, /club, legales e imprimibles — o requieren login de por sí, o
// hacen falta para que el flujo demo funcione.
export default function PublicGate({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  // localStorage es síncrono → sin parpadeo para quien ya entró por PreviewEntry.
  if (isPreviewUnlocked() || user) return <>{children}</>;
  // Mientras se comprueba la sesión NO se enseña "Próximamente": con el móvil
  // lento eso tarda segundos, y quien sí tiene cuenta creía que le habían echado.
  if (loading) return <RouteLoading />;
  // En la app instalada no hay barra de direcciones: "Próximamente" sin enlace
  // sería un callejón sin salida. Quien la tiene instalada es de dentro, así
  // que va directo al login. En el navegador normal todo sigue igual.
  if (isInstalledApp()) return <Navigate to="/auth" replace />;
  return <ComingSoonPage />;
}
