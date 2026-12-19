import '@/design-system/ringside.css';
import type { ReactNode } from 'react';
import type { Profile } from '@/lib/supabase';
import { SkeletonBox } from '@/components/base/Skeleton';
import AppBars from './AppBars';

/** El marco de cualquier pantalla con la sesión iniciada. */
export default function AppShell({ profile, wide, section, children }: {
  profile: Profile;
  /** Tablas y buscadores que en el ordenador aprovechan todo el ancho. */
  wide?: boolean;
  section?: string;
  children: ReactNode;
}) {
  return (
    <div className="ap ap--rail ringside rs-corner rs-account" data-section={section}>
      <AppBars profile={profile} />
      <main className={`ap-main ${wide ? 'ap-main--wide' : ''}`}>{children}</main>
    </div>
  );
}

/** Mientras llegan los datos, con las barras ya puestas. */
export function ShellLoading() {
  return (
    <div role="status" aria-busy="true">
      <SkeletonBox width="62%" height={34} />
      <SkeletonBox width="100%" height={92} style={{ marginTop: 18 }} />
      <SkeletonBox width="100%" height={220} style={{ marginTop: 12 }} />
    </div>
  );
}

/** Antes de saber siquiera quién ha entrado. */
export function PageLoading() {
  return <div className="ap"><div className="ap-main"><ShellLoading /></div></div>;
}
