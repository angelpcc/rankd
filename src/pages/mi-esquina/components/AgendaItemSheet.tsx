import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import BottomSheet from '@/components/base/BottomSheet';
import type { WeightUnit } from '@/lib/units';
import { addDays, mondayOf } from '@/lib/week';
import { isoOf, todayISO, type ActivityPayload, type DayPlanItem, type StrengthPayload } from '../lib/dayPlan';
import { isTraining, itemLines } from '../lib/agendaView';
import { puedeMontarGuion } from './useActivityLauncher';

interface Props {
  item: DayPlanItem;
  unit: WeightUnit;
  opening: boolean;
  onClose: () => void;
  /** Empezar el entreno, o ir a registrarlo si no tiene guion. */
  onRun: () => void;
  onToggleDone: () => void;
  onMove: (date: string) => void;
  onRemove: () => void;
}

/** Un bloque del plan, abierto: qué es, la acción principal y qué más se puede hacer. */
export default function AgendaItemSheet({ item, unit, opening, onClose, onRun, onToggleDone, onMove, onRemove }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const [moving, setMoving] = useState(false);
  const info = itemLines(item, t, unit);

  const strength = item.kind === 'strength' ? (item.payload as StrengthPayload) : null;
  const activity = item.kind === 'activity' ? (item.payload as ActivityPayload) : null;
  const inPlace = !!strength?.routine_id || !!activity?.protocol_id || !!activity?.boxing_id || (!!activity && puedeMontarGuion(item.source, activity));
  // Un día futuro no se puede registrar (no ha pasado), pero sí empezar ahora.
  const canRun = isTraining(item) && !item.completed && item.source !== 'logged' && (inPlace || item.plan_date <= todayISO());
  const canTick = item.kind !== 'note';

  if (moving) {
    const start = mondayOf(new Date(`${item.plan_date}T12:00:00`));
    return (
      <BottomSheet open onClose={() => setMoving(false)} title={t('mc_ag_move_title')}>
        {[0, 7].map((offset) => (
          <div key={offset} className="mb-5">
            <p className="ap-legend">{t(offset ? 'ap_ag_next_week' : 'ap_ag_same_week')}</p>
            <div className="ap-week">
              {Array.from({ length: 7 }, (_, i) => addDays(start, i + offset)).map((d) => (
                <button key={isoOf(d)} type="button" aria-pressed={isoOf(d) === item.plan_date} aria-label={d.toLocaleDateString(locale, { dateStyle: 'full' })} onClick={() => onMove(isoOf(d))}>
                  <span>{d.toLocaleDateString(locale, { weekday: 'short' }).replace('.', '')}</span><strong>{d.getDate()}</strong>
                </button>
              ))}
            </div>
          </div>
        ))}
      </BottomSheet>
    );
  }

  const main = canRun
    ? { label: opening ? t('mc_ag_run_opening') : t(inPlace ? 'ap_ag_start' : 'ap_ag_log'), run: onRun }
    : canTick && !item.completed ? { label: t('mc_sem_mark_done'), run: onToggleDone } : null;

  return (
    <BottomSheet open onClose={onClose} title={info.title}
      footer={main && <button type="button" className="rk-cta w-full" disabled={opening} onClick={main.run}>{main.label}</button>}>
      {info.sub && <p className="ap-sub">{info.sub}</p>}
      {info.done && <p className="ap-sub">{t('ap_ag_done_it', { what: info.done })}</p>}
      {info.details.length > 0 && (
        <div className="ap-list ap-list--raised mt-4">
          {info.details.map((line, i) => {
            const [name, ...rest] = line.split(' · ');
            return <div key={i} className="ap-item" style={{ cursor: 'default', minHeight: 48 }}><span className="ap-item-text"><span>{name}</span></span><span className="ap-item-value">{rest.join(' · ')}</span></div>;
          })}
        </div>
      )}
      <div className="ap-list ap-list--raised mt-4">
        {canTick && (canRun || item.completed) && (
          <button type="button" className="ap-item" onClick={onToggleDone}>
            <i aria-hidden className={item.completed ? 'ri-arrow-go-back-line' : 'ri-check-line'} /><span className="ap-item-text"><span>{t(item.completed ? 'mc_sem_mark_undone' : 'mc_sem_mark_done')}</span></span>
          </button>
        )}
        <button type="button" className="ap-item" onClick={() => setMoving(true)}>
          <i aria-hidden className="ri-calendar-event-line" /><span className="ap-item-text"><span>{t('mc_ag_move_title')}</span></span>
        </button>
        <button type="button" className="ap-item" onClick={onRemove}>
          <i aria-hidden className="ri-delete-bin-line" /><span className="ap-item-text"><span>{t('ap_ag_remove')}</span></span>
        </button>
      </div>
    </BottomSheet>
  );
}
