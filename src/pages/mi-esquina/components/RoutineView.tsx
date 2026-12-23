import '../exercise.css';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import { fmtDecimal } from '@/lib/formatNumber';
import { desdeKg, leerUnidad } from '@/lib/units';
import { TrendBars } from '@/components/app/charts';
import { SkeletonBox } from '@/components/base/Skeleton';
import FullSheet from '@/components/base/FullSheet';
import { equipmentOf, exLabel, libExerciseOf } from '../lib/exercises';
import { fmtSetValue } from '../lib/dayPlan';
import { exerciseKey, keysOf, routineSessions, type MarkRow } from '../lib/marks';
import { lastWeights, routineTotals, type PrescribedExercise, type Routine, type RoutineDay } from '../lib/routines';
import { ExerciseDot } from './ExerciseMedia';
import ExerciseSheet from './ExerciseSheet';
import SetTable from './SetTable';

interface Props {
  profile: Profile;
  routine: Routine;
  /** Cambia al terminar un entreno: la gráfica y los pesos se vuelven a leer. */
  version: number;
  onClose: () => void;
  onStart: (day: RoutineDay) => void;
  onDelete: () => void;
}

type Metric = 'volume' | 'reps';

/** Una rutina por dentro: empezarla, cómo ha ido y qué ejercicios lleva. */
export default function RoutineView({ profile, routine, version, onClose, onStart, onDelete }: Props) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 'en' : 'es';
  const locale = lang === 'en' ? 'en-GB' : 'es-ES';
  const unit = leerUnidad(profile.id);
  const [dayId, setDayId] = useState(routine.days[0]?.id);
  const [metric, setMetric] = useState<Metric>('volume');
  const [open, setOpen] = useState<PrescribedExercise | null>(null);
  const [data, setData] = useState<{ rows: MarkRow[]; last: Map<string, number> } | null>(null);
  const day = routine.days.find((d) => d.id === dayId) ?? routine.days[0];

  // Los pesos salen de donde los coge el entreno guiado: lo que se ve aquí es
  // lo que vendrá puesto al empezar.
  useEffect(() => {
    let alive = true;
    const names = routine.days.flatMap((d) => d.exercises.map((e) => e.name));
    void Promise.all([
      supabase.from('strength_sets').select('*').eq('fighter_profile_id', profile.id).in('exercise', [...new Set(names.flatMap(keysOf))]).order('session_date', { ascending: false }).limit(3000),
      lastWeights(profile.id, names),
    ]).then(([{ data: rows }, last]) => { if (alive) setData({ rows: (rows || []) as MarkRow[], last }); });
    return () => { alive = false; };
  }, [profile.id, routine, version]);

  const sessions = useMemo(() => (data && day ? routineSessions(data.rows, day.exercises.map((e) => keysOf(e.name))) : []), [data, day]);
  const date = (iso: string) => new Date(iso.length > 10 ? iso : `${iso}T12:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  const totals = routineTotals(routine);
  // Sin peso en ninguna sesión (calistenia, circuitos), solo hay repeticiones.
  const metrics: Metric[] = sessions.some((s) => s.volume > 0) ? ['volume', 'reps'] : ['reps'];
  const shown = metrics.includes(metric) ? metric : metrics[0];
  const value = (s: (typeof sessions)[number]) => (shown === 'volume' ? Math.round(desdeKg(s.volume, unit)) : s.reps);
  const last = sessions[sessions.length - 1];
  const said = shown === 'volume' ? unit : t('mc_str_unit_reps');

  const lines = (ex: PrescribedExercise) => {
    const kg = data?.last.get(exerciseKey(ex.name)) ?? ex.weight_kg ?? 0;
    const line = { weight: kg > 0 ? fmtDecimal(desdeKg(kg, unit), 2) : '', value: ex.tracking_mode === 'reps' ? fmtSetValue({ repsMin: ex.reps_min, repsMax: ex.reps_max }, t) : String(ex.value ?? 0) };
    return Array.from({ length: Math.max(1, ex.sets) }, (_, i) => ({ n: String(i + 1), ...line }));
  };

  return (
    <FullSheet title={t('ap_rt_title')} onClose={onClose}>
      <h2 className="ex-name">{routine.name}</h2>
      <p className="ap-sub">{[t('mc_sr_days', { count: totals.days }), t('mc_str_ex_count', { count: totals.exercises }), routine.lastUsedAt && t('mc_sr_used', { date: date(routine.lastUsedAt) })].filter(Boolean).join(' · ')}</p>
      {routine.note && <p className="ap-read mt-2">{routine.note}</p>}

      {routine.days.length > 1 && (
        <div className="ap-chips ap-chips--row ex-pick" role="group" aria-label={t('ap_rt_day')}>
          {routine.days.map((d) => <button key={d.id} type="button" aria-pressed={d.id === day?.id} onClick={() => setDayId(d.id)}>{d.name}</button>)}
        </div>
      )}
      <button type="button" className="rk-cta w-full ex-start" disabled={!day?.exercises.length} onClick={() => day && onStart(day)}><i aria-hidden className="ri-play-fill" />{t('ap_rt_start')}</button>

      {!data ? <SkeletonBox height={150} radius={12} /> : (
        <div className="ex-card">
          {!last ? (
            <p className="ex-none"><i aria-hidden className="ri-bar-chart-2-line" /><span><b>{t('ap_ex_none')}</b>{t('ap_rt_none_text')}</span></p>
          ) : (
            <>
              <p className="ex-now"><strong>{value(last).toLocaleString(locale)}</strong> {said}</p>
              <p className="ap-sub">{t('ap_ex_last', { date: date(last.date) })}</p>
              {sessions.length > 1 ? <TrendBars unit={said} data={sessions.slice(-10).map((s) => ({ label: date(s.date), v: value(s) }))} /> : <p className="ex-one">{t('ap_str_one_more')}</p>}
              {metrics.length > 1 && (
                <div className="ap-chips ap-chips--fit ap-chips--in" role="group" aria-label={t('ap_ex_progress')}>
                  {metrics.map((m) => <button key={m} type="button" aria-pressed={shown === m} onClick={() => setMetric(m)}>{t(`ap_rt_m_${m}`)}</button>)}
                </div>
              )}
              <p className="ap-sub ex-is">{t(`ap_rt_m_${shown}_is`)}</p>
            </>
          )}
        </div>
      )}

      <h2 className="ap-h2 ex-head">{t('ap_rt_exercises')}</h2>
      {day?.note && <p className="ap-sub mb-2">{day.note}</p>}
      {!day?.exercises.length ? <p className="ap-sub">{t('mc_sr_no_exercises')}</p> : (
        <ul className="ex-list">
          {day.exercises.map((ex) => {
            const lib = libExerciseOf(ex.name), gear = equipmentOf(ex.name);
            return (
              <li key={ex.id}>
                <button type="button" onClick={() => setOpen(ex)}>
                  <ExerciseDot name={ex.name} group={ex.group} />
                  <span className="ap-item-text"><span>{lib ? exLabel(lib, lang) : ex.name}</span><small>{[t(`mc_str_mg_${ex.group}`), gear && t(`mc_eq_${gear}`)].filter(Boolean).join(' · ')}</small></span>
                  <i aria-hidden className="ri-arrow-right-s-line" />
                </button>
                {ex.note && <p className="ap-sub">{ex.note}</p>}
                <SetTable lines={lines(ex)} unit={unit} mode={ex.tracking_mode} weightMode={ex.weight_mode} />
              </li>
            );
          })}
        </ul>
      )}
      <button type="button" className="rk-nav-btn w-full mt-6" onClick={onDelete}>{t('ap_rt_delete')}</button>

      {open && <ExerciseSheet profile={profile} name={open.name} group={open.group} onClose={() => setOpen(null)} />}
    </FullSheet>
  );
}
