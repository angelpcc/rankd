import { useTranslation } from 'react-i18next';
import type { Profile } from '@/lib/supabase';
import { ScreenHead } from '@/components/app/ui';
import WeeklyAgenda from './WeeklyAgenda';
import PlanificarPanel from './PlanificarPanel';
import TrainerPlanUpload from './TrainerPlanUpload';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  mode: 'pro' | 'hobby';
  onLogged: () => void;
  /** 'planificar' abre el planificador; cualquier otra cosa, el calendario. */
  tab?: string;
  onTab: (id: string) => void;
  /** Día con el que abrir. */
  date?: string;
  onGoActivity: (date?: string, kind?: string) => void;
  onGoStrength: (date?: string) => void;
  /** Un entreno de boxeo se hace en el temporizador. */
  onGoBoxing: (boxingId: string) => void;
}

/** Agenda: qué toca cada día. Planificar es una pantalla aparte, con su vuelta. */
export default function AgendaHub({ profile, showToast, mode, onLogged, tab, onTab, date, onGoActivity, onGoStrength, onGoBoxing }: Props) {
  const { t } = useTranslation();

  if (tab === 'planificar' || tab === 'rutinas') {
    return (
      <>
        <ScreenHead title={t('mc_ag_routines')} onBack={() => onTab('')} />
        <PlanificarPanel profile={profile} showToast={showToast} onLogged={onLogged} />
        {/* El plan que te pasa el entrenador (foto o mensaje), para tenerlo a mano. */}
        <TrainerPlanUpload profile={profile} showToast={showToast} />
      </>
    );
  }

  return (
    <>
      <ScreenHead title={t('mc_nav_agenda')} action={(
        <button type="button" className="rk-nav-btn" onClick={() => onTab('planificar')}>{t('mc_ag_routines')}</button>
      )} />
      <WeeklyAgenda key={date} initialDate={date} profile={profile} showToast={showToast} mode={mode}
        onGoActivity={onGoActivity} onGoStrength={onGoStrength} onGoBoxing={onGoBoxing} onLogged={onLogged}
        onGoPlanificar={() => onTab('planificar')} />
    </>
  );
}
