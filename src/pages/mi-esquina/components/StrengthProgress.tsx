import '../fuerza.css';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import { isMissingTable } from '@/lib/dbState';
import { leerUnidad } from '@/lib/units';
import { ShellLoading } from '@/components/app/AppShell';
import { TrendBars } from '@/components/app/charts';
import { Empty, Switch } from '@/components/app/ui';
import { MUSCLE_GROUPS, muscleGroupOf, type MuscleGroup } from '../lib/exercises';
import type { MarkRow } from '../lib/marks';
import { startOfWeekISO } from '../lib/strength';
import StrengthMarks from './StrengthMarks';

interface Props { profile: Profile }

type Row = MarkRow & { muscle_group: string | null };

type GroupKey = MuscleGroup | 'other';
const ORDER: GroupKey[] = [...MUSCLE_GROUPS, 'other'];
const WEEKS_BACK = 9;

const fmtShort = (iso: string, locale: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short' });

/** Cómo evoluciona un ejercicio, o cuánto se trabaja un músculo cada semana. */
export default function StrengthProgress({ profile }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const [rows, setRows] = useState<Row[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [view, setView] = useState<'exercise' | 'group'>('exercise');
  const [exercise, setExercise] = useState('');
  const [picked, setPicked] = useState<GroupKey | null>(null);
  const load = useCallback(async () => {
    setState('loading');
    const { data, error } = await supabase.from('strength_sets').select('*')
      .eq('fighter_profile_id', profile.id).order('session_date', { ascending: false }).limit(4000);
    if (error && !isMissingTable(error)) { setState('error'); return; }
    setRows((data || []) as Row[]);
    setState('ready');
  }, [profile.id]);
  useEffect(() => { void load(); }, [load]);

  const exercises = useMemo(() => {
    const seen = new Map<string, { label: string; days: Set<string> }>();
    rows.forEach((r) => { const x = seen.get(r.exercise) || { label: r.exercise_label, days: new Set<string>() }; x.days.add(r.session_date); seen.set(r.exercise, x); });
    return [...seen].map(([key, x]) => ({ key, label: x.label, n: x.days.size }));
  }, [rows]);
  // Se empieza por uno que ya tenga algo que comparar.
  const selectedEx = exercise || (exercises.find((e) => e.n > 1) || exercises[0])?.key || '';

  const groupOf = (r: Row): GroupKey => (r.muscle_group && ORDER.includes(r.muscle_group as GroupKey) ? (r.muscle_group as GroupKey) : (muscleGroupOf(r.exercise_label) || 'other'));
  const groups = MUSCLE_GROUPS.filter((g) => rows.some((r) => groupOf(r) === g));
  // Por defecto, el grupo entrenado más recientemente: no el primero de la lista.
  const lastOf = (g: GroupKey) => rows.reduce((m, r) => (groupOf(r) === g && r.session_date > m ? r.session_date : m), '');
  const group = picked ?? [...groups].sort((a, b) => lastOf(b).localeCompare(lastOf(a)))[0];
  const weeks = Array.from({ length: WEEKS_BACK }, (_, i) => ({ start: startOfWeekISO(-(WEEKS_BACK - 1 - i)), sets: 0 }));
  rows.forEach((r) => { if (groupOf(r) !== group) return; const w = weeks.filter((x) => x.start <= r.session_date).pop(); if (w) w.sets += 1; });

  if (state === 'loading') return <ShellLoading />;
  if (state === 'error') return <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} />;
  if (rows.length === 0) return <Empty icon="ri-line-chart-line" title={t('mc_sp_no_ex')} text={t('mc_sp_no_ex_hint')} />;

  const thisWeek = weeks[WEEKS_BACK - 1].sets;
  const lastWeek = weeks[WEEKS_BACK - 2].sets;

  return (
    <>
      <Switch<'exercise' | 'group'> value={view} onChange={setView} items={[{ id: 'exercise', label: t('mc_sp_view_ex') }, { id: 'group', label: t('mc_sp_view_group') }]} />

      {view === 'exercise' ? (
        <>
          <select className="ap-input" value={selectedEx} aria-label={t('mc_sp_view_ex')} onChange={(e) => setExercise(e.target.value)}>
            {exercises.map((e) => <option key={e.key} value={e.key}>{e.label}</option>)}
          </select>
          <div className="mt-3"><StrengthMarks key={selectedEx} rows={rows.filter((r) => r.exercise === selectedEx)} unit={leerUnidad(profile.id)} periods /></div>
        </>
      ) : (
        <>
          <select className="ap-input" value={group} aria-label={t('mc_sp_view_group')} onChange={(e) => setPicked(e.target.value as GroupKey)}>
            {groups.map((g) => <option key={g} value={g}>{t(`mc_str_mg_${g}`)}</option>)}
          </select>
          <div className="ap-prog">
            <p><strong>{thisWeek}</strong> {t('mc_sp_sets')}{thisWeek !== lastWeek && <b data-up={thisWeek > lastWeek || undefined}>{thisWeek > lastWeek ? '+' : '−'}{Math.abs(thisWeek - lastWeek)}</b>}</p>
            <small>{t('ap_str_week_vs', { n: lastWeek })}</small>
            {weeks.some((w) => w.sets > 0) ? <TrendBars data={weeks.map((w) => ({ label: fmtShort(w.start, locale), v: w.sets }))} unit={t('mc_sp_sets')} /> : <p className="ap-sub mt-3">{t('ap_str_no_weeks', { n: WEEKS_BACK })}</p>}
          </div>
        </>
      )}
    </>
  );
}
