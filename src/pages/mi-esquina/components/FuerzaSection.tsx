import { lazy, Suspense, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type Profile } from '@/lib/supabase';
import { Tabs } from '@/components/app/ui';
import { SkeletonBox } from '@/components/base/Skeleton';
import SavedRoutines from './SavedRoutines';
import StrengthLog from './StrengthLog';
import StrengthProgress from './StrengthProgress';

// Llevan los dibujos de los ejercicios: se descargan al entrar, no con la app.
const ExerciseLibrary = lazy(() => import('./ExerciseLibrary'));
const MobilityRoutines = lazy(() => import('./MobilityRoutines'));

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** Avisa a la página de que hay una sesión nueva (o una menos). */
  onLogged?: () => void;
  tab?: string;
  onTab: (id: string) => void;
  /** Día del bloque que se viene a resolver, si viene de la Agenda. */
  initialDate?: string;
  /** Programar es de la Agenda. */
  onGoAgenda: () => void;
}

// Se entra directamente a registrar, que es a lo que se viene. Movilidad tiene
// su pestaña porque es trabajo propio, con su propia lógica (zonas del cuerpo,
// no grupos musculares); metida en la biblioteca quedaba enterrada.
const TABS = [
  { id: 'registrar', key: 'mc_str_tab_log' },
  { id: 'historial', key: 'mc_str_tab_history' },
  { id: 'progresion', key: 'mc_str_tab_progress' },
  { id: 'biblioteca', key: 'mc_str_tab_library' },
  { id: 'movilidad', key: 'mc_str_tab_mobility' },
];

export default function FuerzaSection({ profile, showToast, onLogged, tab, onTab, initialDate, onGoAgenda }: Props) {
  const { t } = useTranslation();
  const active = TABS.some((x) => x.id === tab) ? (tab as string) : 'registrar';
  // Sube al guardar desde aquí: el historial y la progresión vuelven a cargar.
  const [saved, setSaved] = useState(0);
  const logged = () => { setSaved((k) => k + 1); onLogged?.(); };

  return (
    <>
      <Tabs items={TABS.map((x) => ({ id: x.id, label: t(x.key) }))} value={active} onChange={onTab} />
      {active === 'registrar' && (
        <>
          <StrengthLog view="register" profile={profile} showToast={showToast} initialDate={initialDate} onPlan={onGoAgenda} onLogged={logged} />
          <SavedRoutines profile={profile} showToast={showToast} onChanged={logged} />
        </>
      )}
      {active === 'historial' && <StrengthLog key={saved} view="history" profile={profile} showToast={showToast} onLogged={onLogged} />}
      {active === 'progresion' && <StrengthProgress key={saved} profile={profile} />}
      <Suspense fallback={<SkeletonBox height={320} radius={12} />}>
        {active === 'biblioteca' && <ExerciseLibrary profile={profile} isPro={profile.athlete_mode !== 'hobby'} />}
        {active === 'movilidad' && <MobilityRoutines />}
      </Suspense>
    </>
  );
}
