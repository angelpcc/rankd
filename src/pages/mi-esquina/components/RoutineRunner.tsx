import '../fuerza.css';
import '../runner.css';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import BottomSheet from '@/components/base/BottomSheet';
import { ShellLoading } from '@/components/app/AppShell';
import { type Profile } from '@/lib/supabase';
import { fmtDecimal } from '@/lib/formatNumber';
import { aKg, desdeKg, leerUnidad } from '@/lib/units';
import { fmtSetCount, fmtWeight, todayISO } from '../lib/dayPlan';
import { lastWeights, type LoggedSet, type PrescribedExercise, type Routine, type RoutineDay } from '../lib/routines';
import DayChips from './DayChips';

interface Props {
  profile: Profile;
  routine: Routine;
  day: RoutineDay;
  saving: boolean;
  /** Día al que pertenece la sesión (lo pasa la Agenda). Sin él, hoy; nunca en el futuro. */
  initialDate?: string;
  onExit: () => void;
  onFinish: (date: string, slot: string | null, sets: LoggedSet[]) => void;
}

/** Lo escrito en cada serie, tal cual: "62," es un número a medias, no un error. */
interface SetState { done: boolean; reps: string; weight: string }

const SLOTS: { id: string | null; labelKey: string }[] = [
  { id: null, labelKey: 'mc_rp_slot_none' },
  { id: 'morning', labelKey: 'mc_rp_slot_morning' },
  { id: 'afternoon', labelKey: 'mc_rp_slot_afternoon' },
  { id: 'evening', labelKey: 'mc_rp_slot_evening' },
];

const num = (v: string) => { const n = parseFloat(v.replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : 0; };
const write = (n: number) => (n > 0 ? fmtDecimal(n, 2) : '');

/**
 * La rutina en marcha: un ejercicio abierto y sus series para ir tachando. Al
 * acabar uno se abre el siguiente. El peso viene puesto con el de la última
 * vez, y solo se guardan las series tachadas.
 */
export default function RoutineRunner({ profile, routine, day, saving, initialDate, onExit, onFinish }: Props) {
  const { t } = useTranslation();
  const unit = leerUnidad(profile.id);
  const [state, setState] = useState<Record<string, SetState[]> | null>(null);
  const [openId, setOpenId] = useState<string | null>(day.exercises[0]?.id ?? null);
  const [date, setDate] = useState(() => (initialDate && initialDate < todayISO() ? initialDate : todayISO()));
  const [slot, setSlot] = useState<string | null>(null);
  const [sheet, setSheet] = useState<'finish' | 'exit' | null>(null);

  // Se pide una sola vez al abrir; si la consulta falla, vale lo prescrito.
  useEffect(() => {
    let alive = true;
    void lastWeights(profile.id, day.exercises.map((e) => e.name)).then((last) => {
      if (!alive) return;
      const next: Record<string, SetState[]> = {};
      for (const ex of day.exercises) {
        const kg = last.get(ex.name.trim().toLowerCase().replace(/\s+/g, ' ')) ?? ex.weight_kg ?? 0;
        const reps = ex.tracking_mode === 'reps' ? ex.reps_min : ex.value;
        next[ex.id] = Array.from({ length: Math.max(1, ex.sets) }, () => ({ done: false, reps: write(reps || 0), weight: write(desdeKg(kg, unit)) }));
      }
      setState(next);
    });
    return () => { alive = false; };
  }, [profile.id, day, unit]);

  const all = state ? day.exercises.flatMap((e) => state[e.id]) : [];
  const done = all.filter((s) => s.done).length;

  const put = (id: string, sets: SetState[]) => setState((s) => s && { ...s, [id]: sets });
  const patch = (id: string, i: number, v: Partial<SetState>) => put(id, state![id].map((s, k) => (k === i ? { ...s, ...v } : s)));

  /** Al tachar el último, se abre el siguiente que quede por hacer. */
  const moveOn = (id: string, sets: SetState[]) => {
    if (!sets.every((s) => s.done)) return;
    const at = day.exercises.findIndex((e) => e.id === id);
    const rest = [...day.exercises.slice(at + 1), ...day.exercises.slice(0, at)];
    setOpenId(rest.find((e) => state![e.id].some((s) => !s.done))?.id ?? null);
  };
  /** Tachar una serie arrastra su peso a las que faltan: evita reteclearlo cuatro veces. */
  const toggle = (id: string, i: number) => {
    const cur = state![id][i];
    const on = !cur.done;
    const sets = state![id].map((s, k) => (k === i ? { ...s, done: on } : on && k > i && !s.done ? { ...s, reps: cur.reps, weight: cur.weight } : s));
    put(id, sets);
    if (on) { try { navigator.vibrate?.(20); } catch { /* sin vibración */ } moveOn(id, sets); }
  };
  const markAll = (id: string) => { const sets = state![id].map((s) => ({ ...s, done: true })); put(id, sets); moveOn(id, sets); };

  const collect = (): LoggedSet[] => day.exercises.flatMap((ex) => state![ex.id].filter((s) => s.done).map((s) => ({
    exerciseName: ex.name, group: ex.group, weightMode: ex.weight_mode, trackingMode: ex.tracking_mode,
    reps: Math.round(num(s.reps)), weight: aKg(num(s.weight), unit), note: ex.note,
  })));

  const planned = (ex: PrescribedExercise) => [
    fmtSetCount(ex.sets, { repsMin: ex.reps_min, repsMax: ex.reps_max, value: ex.value, trackingMode: ex.tracking_mode }, t),
    ex.weight_kg ? fmtWeight(ex.weight_kg, ex.weight_mode, t, unit) : '',
  ].filter(Boolean).join(' · ');
  const unitOf = (ex: PrescribedExercise) => t(ex.tracking_mode === 'reps' ? 'mc_rp_unit_reps' : ex.tracking_mode === 'time' ? 'mc_str_unit_sec' : 'mc_str_unit_m');

  return createPortal((
    <div className="ap rn">
      <header className="rn-top">
        <button type="button" className="ap-icon" aria-label={t('mc_close')} onClick={() => (done ? setSheet('exit') : onExit())}><i aria-hidden className="ri-close-line" /></button>
        <div><h1>{day.name || routine.name}</h1><p>{t('mc_rp_progress', { done, total: all.length })}</p></div>
      </header>
      <div className="rn-bar" aria-hidden><i style={{ width: `${all.length ? (done / all.length) * 100 : 0}%` }} /></div>

      {!state ? <ShellLoading /> : (
        <main className="rn-main">
          {day.exercises.map((ex) => {
            const sets = state[ex.id];
            const n = sets.filter((s) => s.done).length;
            const open = openId === ex.id;
            const withWeight = ex.weight_mode !== 'bodyweight';
            return (
              <section key={ex.id} className="st-ex rn-ex">
                <button type="button" className="ap-item" aria-expanded={open} onClick={() => setOpenId(open ? null : ex.id)}>
                  <i aria-hidden className={n === sets.length ? 'ri-checkbox-circle-fill' : 'ri-checkbox-blank-circle-line'} data-on={n === sets.length || undefined} />
                  <span className="ap-item-text"><span>{ex.name}</span><small>{planned(ex)}</small></span>
                  <b className="ap-item-value">{n}/{sets.length}</b>
                </button>
                {open && (
                  <div className="st-body">
                    {ex.note && <p className="ap-sub mb-3">{ex.note}</p>}
                    <div className="st-sets rn-sets" data-noweight={!withWeight || undefined}>
                      <small /><small>{unitOf(ex)}</small>{withWeight && <small>{unit}</small>}<small />
                      {sets.map((s, i) => (
                        <div key={i} className="contents">
                          <b>{i + 1}</b>
                          <input className="ap-input" inputMode="numeric" value={s.reps} aria-label={`${t('ap_str_set')} ${i + 1}: ${unitOf(ex)}`} onFocus={(e) => e.target.select()} onChange={(e) => patch(ex.id, i, { reps: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
                          {withWeight && <input className="ap-input" inputMode="decimal" value={s.weight} aria-label={`${t('ap_str_set')} ${i + 1}: ${t('mc_rp_weight')}`} onFocus={(e) => e.target.select()} onChange={(e) => patch(ex.id, i, { weight: e.target.value.replace(/[^\d.,]/g, '').slice(0, 6) })} />}
                          <button type="button" className="rn-check" aria-pressed={s.done} aria-label={t('mc_rp_set_n', { n: i + 1 })} onClick={() => toggle(ex.id, i)}><i aria-hidden className="ri-check-line" /></button>
                        </div>
                      ))}
                    </div>
                    {n < sets.length && sets.length > 1 && <button type="button" className="rk-nav-btn w-full mb-3" onClick={() => markAll(ex.id)}>{t('mc_rp_check_all')}</button>}
                  </div>
                )}
              </section>
            );
          })}
          <p className="ap-sub mt-4">{t('ap_rn_hint')}</p>
        </main>
      )}

      <footer className="rn-foot"><button type="button" className="rk-cta w-full" disabled={!done} onClick={() => setSheet('finish')}>{t('mc_rp_finish_cta')}</button></footer>

      <BottomSheet open={sheet === 'exit'} onClose={() => setSheet(null)} title={t('mc_rp_exit_title')}
        footer={(
          <div className="space-y-2">
            <button type="button" className="rk-cta w-full" onClick={() => setSheet('finish')}>{t('mc_rp_exit_save')}</button>
            <button type="button" className="rk-nav-btn w-full" onClick={onExit}>{t('mc_rp_exit_discard')}</button>
          </div>
        )}>
        <p className="ap-read">{t('ap_rn_exit', { done, total: all.length })}</p>
      </BottomSheet>

      <BottomSheet open={sheet === 'finish'} onClose={() => setSheet(null)} title={t('mc_rp_finish_title')}
        footer={<button type="button" className="rk-cta w-full" disabled={saving} onClick={() => onFinish(date, slot, collect())}>{t(saving ? 'mc_saving' : 'ap_rn_save')}</button>}>
        <div className="space-y-5">
          <p className="ap-read">{t('ap_rn_finish', { done, total: all.length })}</p>
          <DayChips value={date} onChange={setDate} />
          <details className="ap-fold">
            <summary>{t('ap_str_more')}</summary>
            <p className="ap-legend pt-2">{t('ap_rn_slot')}</p>
            <div className="ap-chips">{SLOTS.map((s) => <button key={s.labelKey} type="button" aria-pressed={slot === s.id} onClick={() => setSlot(s.id)}>{t(s.labelKey)}</button>)}</div>
          </details>
        </div>
      </BottomSheet>
    </div>
  ), document.body);
}
