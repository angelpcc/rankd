import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { BoxingSession } from '../lib/boxing';
import type { Protocol } from '../lib/protocols';
import type { Routine } from '../lib/routines';
import { type DayAssignment } from '../lib/planLanding';
import DayPicks from './DayPicks';

interface Props {
  routine?: Routine;
  protocol?: Protocol;
  /** Entreno de boxeo por asaltos. Se coloca igual que un protocolo: por días. */
  boxing?: BoxingSession;
  saving?: boolean;
  /** Elegir esta semana o la siguiente. */
  weekSwitch?: ReactNode;
  onCancel: () => void;
  onConfirmRoutine?: (a: DayAssignment[]) => void;
  onConfirmProtocol?: (dows: number[]) => void;
}

/**
 * "¿Qué días haces esto?". Lo importado no trae fecha y la Agenda solo entiende
 * días, así que se pregunta. Se puede saltar: queda guardado sin días.
 */
export default function PlanLanding({ routine, protocol, boxing, saving, weekSwitch, onCancel, onConfirmRoutine, onConfirmProtocol }: Props) {
  const { t } = useTranslation();
  // Rutina: un día de la semana por cada día de la rutina.
  const [asign, setAsign] = useState<Record<string, number | null>>({});
  // Protocolo: los días en que se repite, que pueden ser varios.
  const [dows, setDows] = useState<number[]>([]);
  const ready = routine ? Object.values(asign).some((v) => v != null) : dows.length > 0;

  const confirm = () => {
    if (routine) onConfirmRoutine?.(routine.days.map((d) => ({ dayId: d.id, dow: asign[d.id] ?? null })));
    else onConfirmProtocol?.(dows);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="ap-h2">{t('mc_land_title')}</h2>
        <p className="ap-sub mt-1">{t('mc_land_desc')}</p>
      </div>

      {weekSwitch}

      {routine?.days.map((d) => (
        <div key={d.id}>
          <p className="ap-legend">{d.name || t('mc_land_day_unnamed')} · {t('mc_land_ex_count', { count: d.exercises.length })}</p>
          {/* Volver a tocar el día elegido lo quita. */}
          <DayPicks label={d.name} isOn={(n) => asign[d.id] === n} onPick={(n) => setAsign((p) => ({ ...p, [d.id]: p[d.id] === n ? null : n }))} />
        </div>
      ))}

      {(protocol || boxing) && (
        <div>
          <p className="ap-legend">{(protocol || boxing)?.name}</p>
          <DayPicks label={t('mc_land_title')} isOn={(n) => dows.includes(n)} onPick={(n) => setDows((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]))} />
        </div>
      )}

      <div className="grid gap-2">
        <button type="button" onClick={confirm} disabled={saving || !ready} className="rk-cta w-full">{saving ? t('mc_saving') : t('mc_land_confirm')}</button>
        <button type="button" onClick={onCancel} disabled={saving} className="rk-nav-btn w-full">{t('mc_land_skip')}</button>
      </div>
    </div>
  );
}
