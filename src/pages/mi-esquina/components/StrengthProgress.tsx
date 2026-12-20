import '../fuerza.css';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Bar, BarChart, Cell, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { supabase, type Profile } from '@/lib/supabase';
import { isMissingTable } from '@/lib/dbState';
import { addDays, isoOf } from '@/lib/week';
import { ShellLoading } from '@/components/app/AppShell';
import { Empty, Switch } from '@/components/app/ui';
import { MUSCLE_GROUPS, muscleGroupOf, weightModeOf, trackingModeOf, type MuscleGroup, type WeightMode, type TrackingMode } from '../lib/exercises';
import { startOfWeekISO } from '../lib/strength';

interface Props { profile: Profile }

interface Row {
  exercise: string;
  exercise_label: string;
  session_date: string;
  reps: number;
  reps_max?: number | null;
  weight_kg: number | string;
  muscle_group: string | null;
  weight_mode: string | null;
  tracking_mode: string | null;
  notes?: string | null;
  /** Máquina o polea concreta (migración 0047). */
  machine_label?: string | null;
  /** Escalón de una serie descendente (migración 0047). */
  drop_step?: number | null;
}

/** Vacío, null y undefined son la misma máquina: "sin especificar". */
const normMachine = (s?: string | null): string =>
  (s || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');

type GroupKey = MuscleGroup | 'other';
const ORDER: GroupKey[] = [...MUSCLE_GROUPS, 'other'];
const WEEKS_BACK = 9;

/** Periodos del selector, en días. null = todo. */
const PERIODS: [number | null, string][] = [[28, 'mc_sp_period_4w'], [84, 'mc_sp_period_12w'], [180, 'mc_sp_period_6m'], [null, 'mc_sp_period_all']];

/** Métricas comparables de una misma sesión. */
type Metric = 'weight' | 'reps' | 'volume' | 'e1rm';

/**
 * 1RM estimado (Epley). Es una ESTIMACIÓN aritmética de la carga máxima
 * teórica, no una recomendación de entrenamiento ni un dato de salud; por eso
 * solo se muestra cuando hay peso y repeticiones reales que la sustenten.
 */
function epley(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  return +(weight * (1 + reps / 30)).toFixed(1);
}

const fmtShort = (iso: string, locale: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short' });
const AXIS = { tickLine: false, axisLine: false, tick: { fill: 'var(--muted)', fontSize: 12 } } as const;

/** Cómo evoluciona un ejercicio, o cuánto se trabaja un músculo cada semana. */
export default function StrengthProgress({ profile }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const [rows, setRows] = useState<Row[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [view, setView] = useState<'exercise' | 'group'>('exercise');
  const [exercise, setExercise] = useState('');
  const [picked, setPicked] = useState<GroupKey | null>(null);
  // undefined = el periodo más corto en el que hay algo que comparar.
  const [period, setPeriod] = useState<number | null | undefined>(undefined);
  const [metric, setMetric] = useState<Metric>('weight');
  const [machine, setMachine] = useState<string | null>(null);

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

  const machines = useMemo(() => {
    const m = new Map<string, { label: string; n: number }>();
    rows.filter((r) => r.exercise === selectedEx).forEach((r) => { const k = normMachine(r.machine_label); const x = m.get(k) || { label: (r.machine_label || '').trim(), n: 0 }; x.n += 1; m.set(k, x); });
    return [...m].sort((a, b) => b[1].n - a[1].n).map(([key, v]) => ({ key, label: v.label }));
  }, [rows, selectedEx]);
  const activeMachine = machine ?? machines[0]?.key ?? '';

  const prog = useMemo(() => {
    // Una sola máquina y sin las bajadas: si no, la línea mezcla dos escalas.
    const exRows = rows.filter((r) => r.exercise === selectedEx && normMachine(r.machine_label) === activeMachine && (!r.drop_step || r.drop_step === 1));
    const label = exRows[0]?.exercise_label || selectedEx;
    const wm: WeightMode = (exRows.find((r) => r.weight_mode)?.weight_mode as WeightMode) || weightModeOf(label);
    const tm: TrackingMode = (exRows.find((r) => r.tracking_mode)?.tracking_mode as TrackingMode) || trackingModeOf(label);
    const loaded = exRows.some((r) => Number(r.weight_kg) > 0);
    const metrics: Metric[] = tm !== 'reps' ? [] : loaded ? ['weight', 'reps', 'volume', 'e1rm'] : ['reps'];
    const active: Metric = metrics.includes(metric) ? metric : metrics[0] ?? 'weight';

    const daysIn = (d: number | null) => new Set(exRows.filter((r) => d === null || r.session_date >= isoOf(addDays(new Date(), -d))).map((r) => r.session_date)).size;
    const used = period !== undefined ? period : (PERIODS.find(([d]) => d !== 28 && daysIn(d) > 1)?.[0] ?? null);
    const since = used === null ? '' : isoOf(addDays(new Date(), -used));

    const by = new Map<string, number>();
    exRows.filter((r) => r.session_date >= since).forEach((r) => {
      const w = Number(r.weight_kg) || 0;
      const cur = by.get(r.session_date) ?? 0;
      by.set(r.session_date, tm !== 'reps' || active === 'reps' ? Math.max(cur, r.reps)
        : active === 'volume' ? cur + w * r.reps : Math.max(cur, active === 'e1rm' ? epley(w, r.reps) : w));
    });
    const series = [...by].sort((a, b) => a[0].localeCompare(b[0])).map(([iso, v]) => ({ iso, date: fmtShort(iso, locale), v: +v.toFixed(1) }));
    return { wm, tm, metrics, active, used, series, total: daysIn(null) };
  }, [rows, selectedEx, activeMachine, metric, period, locale]);

  const groupOf = (r: Row): GroupKey => (r.muscle_group && ORDER.includes(r.muscle_group as GroupKey) ? (r.muscle_group as GroupKey) : (muscleGroupOf(r.exercise_label) || 'other'));
  const groups = MUSCLE_GROUPS.filter((g) => rows.some((r) => groupOf(r) === g));
  const group = picked ?? groups[0];
  const weeks = Array.from({ length: WEEKS_BACK }, (_, i) => ({ start: startOfWeekISO(-(WEEKS_BACK - 1 - i)), sets: 0 }));
  rows.forEach((r) => { if (groupOf(r) !== group) return; const w = weeks.filter((x) => x.start <= r.session_date).pop(); if (w) w.sets += 1; });

  if (state === 'loading') return <ShellLoading />;
  if (state === 'error') return <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} />;
  if (rows.length === 0) return <Empty icon="ri-line-chart-line" title={t('mc_sp_no_ex')} text={t('mc_sp_no_ex_hint')} />;

  const unit = prog.tm === 'time' ? 's' : prog.tm === 'distance' ? 'm' : prog.active === 'reps' ? t('mc_sp_u_reps') : 'kg';
  const first = prog.series[0];
  const last = prog.series[prog.series.length - 1];
  const gain = prog.series.length > 1 ? +(last.v - first.v).toFixed(1) : 0;
  const values = prog.series.map((p) => p.v);
  // Escala en números redondos: de 5 en 5, o de 1 en 1 si se mueve poco.
  const [lo, hi] = [Math.min(...values), Math.max(...values)];
  const step = hi > 20 ? 5 : 1;
  const domain: [number, number] = [Math.max(0, (Math.ceil(lo / step) - 1) * step), (Math.floor(hi / step) + 1) * step];
  const thisWeek = weeks[WEEKS_BACK - 1].sets;
  const lastWeek = weeks[WEEKS_BACK - 2].sets;
  const tip = { contentStyle: { background: 'var(--raised)', border: 0, borderRadius: 8, fontSize: 14, color: 'var(--text)' }, labelStyle: { color: 'var(--muted)' }, itemStyle: { color: 'var(--text)' }, separator: '' };

  return (
    <>
      <Switch<'exercise' | 'group'> value={view} onChange={setView} items={[{ id: 'exercise', label: t('mc_sp_view_ex') }, { id: 'group', label: t('mc_sp_view_group') }]} />

      {view === 'exercise' ? (
        <>
          <select className="ap-input" value={selectedEx} aria-label={t('mc_sp_view_ex')} onChange={(e) => { setExercise(e.target.value); setMachine(null); setPeriod(undefined); }}>
            {exercises.map((e) => <option key={e.key} value={e.key}>{e.label}</option>)}
          </select>
          {machines.length > 1 && (
            <select className="ap-input mt-2" value={activeMachine} aria-label={t('mc_str_machine_label')} onChange={(e) => setMachine(e.target.value)}>
              {machines.map((m) => <option key={m.key} value={m.key}>{m.label || t('mc_str_machine_none')}</option>)}
            </select>
          )}

          {prog.series.length === 0 ? <div className="mt-4"><Empty icon="ri-line-chart-line" title={t('mc_sp_need_2_period')} /></div> : (
            <div className="st-prog">
              <p><strong>{last.v.toLocaleString(locale)}</strong> {unit}{gain !== 0 && <b data-up={gain > 0 || undefined}>{gain > 0 ? '+' : '−'}{Math.abs(gain).toLocaleString(locale)} {unit}</b>}</p>
              <small>{prog.series.length > 1 ? t('ap_str_since', { date: first.date, n: prog.series.length }) : t('ap_str_one_more')}</small>
              {prog.series.length > 1 && (
                <div style={{ height: 190 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={prog.series} margin={{ top: 12, right: 12, left: -18, bottom: 0 }}>
                      <XAxis dataKey="date" {...AXIS} minTickGap={28} />
                      <YAxis domain={domain} ticks={[domain[0], (domain[0] + domain[1]) / 2, domain[1]]} width={48} {...AXIS} />
                      <Tooltip {...tip} cursor={{ stroke: 'var(--line-2)' }} formatter={(v: number) => [`${v.toLocaleString(locale)} ${unit}`, '']} />
                      <Line type="monotone" dataKey="v" stroke="var(--text)" strokeWidth={2.5} dot={{ r: 3.5, fill: 'var(--text)', strokeWidth: 0 }} activeDot={{ r: 6, fill: 'var(--text)', strokeWidth: 0 }} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          )}

          {prog.total > 1 && (
            <div className="ap-chips ap-chips--fit mt-3" role="group" aria-label={t('mc_sp_period_label')}>
              {PERIODS.map(([d, k]) => <button key={k} type="button" aria-pressed={prog.used === d} onClick={() => setPeriod(d)}>{t(k)}</button>)}
            </div>
          )}
          {prog.metrics.length > 1 && (
            <label className="st-metric">
              <span>{t('ap_str_measure')}</span>
              <select className="ap-input" value={prog.active} onChange={(e) => setMetric(e.target.value as Metric)}>
                {prog.metrics.map((m) => <option key={m} value={m}>{t(`ap_str_m_${m}`)}</option>)}
              </select>
            </label>
          )}
        </>
      ) : (
        <>
          <select className="ap-input" value={group} aria-label={t('mc_sp_view_group')} onChange={(e) => setPicked(e.target.value as GroupKey)}>
            {groups.map((g) => <option key={g} value={g}>{t(`mc_str_mg_${g}`)}</option>)}
          </select>
          <div className="st-prog">
            <p><strong>{thisWeek}</strong> {t('mc_sp_sets')}{thisWeek !== lastWeek && <b data-up={thisWeek > lastWeek || undefined}>{thisWeek > lastWeek ? '+' : '−'}{Math.abs(thisWeek - lastWeek)}</b>}</p>
            <small>{t('ap_str_week_vs', { n: lastWeek })}</small>
            {weeks.some((w) => w.sets > 0) ? (
              <div style={{ height: 190 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeks.map((w) => ({ ...w, label: fmtShort(w.start, locale) }))} margin={{ top: 12, right: 4, left: -18, bottom: 0 }}>
                    <XAxis dataKey="label" {...AXIS} minTickGap={16} />
                    <YAxis allowDecimals={false} tickCount={4} width={48} {...AXIS} />
                    <Tooltip {...tip} cursor={{ fill: 'var(--line)' }} formatter={(v: number) => [`${v} ${t('mc_sp_sets')}`, '']} />
                    <Bar dataKey="sets" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false}>
                      {weeks.map((w, i) => <Cell key={w.start} fill={i === WEEKS_BACK - 1 ? 'var(--text)' : 'var(--muted)'} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : <p className="ap-sub mt-3">{t('ap_str_no_weeks', { n: WEEKS_BACK })}</p>}
          </div>
        </>
      )}
    </>
  );
}
