import { type ReactNode } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { hasStoredSession } from '@/lib/storedSession';
import PublicGate from '@/components/feature/PublicGate';
import AppEntryPage from '@/pages/app-entry/page';
import RouteLoading from '@/router/RouteLoading';

/**
 * La portada es para quien no tiene cuenta. Con la sesión iniciada, la raíz
 * abre la app: los iconos instalados antes de diciembre de 2026 apuntan aquí
 * (el móvil guarda la dirección con la que se instaló) y se quedaban en
 * "Crear cuenta gratis" con la sesión puesta.
 */
export default function HomeEntry({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  if (user) return <AppEntryPage />;
  if (loading && hasStoredSession()) return <RouteLoading />;
  return <PublicGate>{children}</PublicGate>;
}
