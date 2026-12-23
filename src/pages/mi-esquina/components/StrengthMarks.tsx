import '../exercise.css';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PeriodChips, TrendLine } from '@/components/app/charts';
import { fmtDecimal } from '@/lib/formatNumber';
import { shortestPeriod, sinceOf } from '@/lib/periods';
import { desdeKg, type WeightUnit } from '@/lib/units';
import { marksOf, metricsOf, normMachine, recordOf, weightModeIn, type Mark, type MarkRow, type Metric } from '../lib/marks';

const SUFFIX: Record<string, string> = { per_side: 'ap_str_side', per_dumbbell: 'ap_str_hand', bodyweight: 'ap_str_extra' };

interface Props {
  /** Las series de un solo ejercicio. */
  rows: MarkRow[];
  unit: WeightUnit;
  /** Deja elegir cuánto tiempo se mira. */
  periods?: boolean;
}

/** El progreso en un ejercicio: una cifra, su gráfica, qué cifra mirar y los récords. */
export default function StrengthMarks({ rows, unit, periods }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short', ...(iso.slice(0, 4) !== String(new Date().getFullYear()) && { year: '2-digit' }) });
  const [picked, setPicked] = useState<Metric>('weight');
  const [machine, setMachine] = useState<string | null>(null);
  // undefined = el periodo más corto en el que hay algo que comparar.
  const [period, setPeriod] = useState<number | null | undefined>(undefined);

  // Cada máquina, por su lado: 18 en una polea y 30 en otra no es haber mejorado.
  const machines = useMemo(() => {
    const m = new Map<string, { label: string; n: number }>();
    rows.forEach((r) => { const k = normMachine(r.machine_label), x = m.get(k) || { label: (r.machine_label || '').trim(), n: 0 }; x.n += 1; m.set(k, x); });
    return [...m].sort((a, b) => b[1].n - a[1].n).map(([key, v]) => ({ key, label: v.label }));
  }, [rows]);
  const on = machines.some((m) => m.key === machine) ? machine : machines[0]?.key;
  const own = useMemo(() => rows.filter((r) => normMachine(r.machine_label) === on), [rows, on]);
  const metrics = useMemo(() => metricsOf(own), [own]);
  const metric = metrics.includes(picked) ? picked : metrics[0];
  const all = useMemo(() => marksOf(own, metric), [own, metric]);

  const suffix = SUFFIX[weightModeIn(own)] && metrics[0] === 'weight' ? t(SUFFIX[weightModeIn(own)]) : '';
  const kg = (n: number, dec = 2) => fmtDecimal(desdeKg(n, unit), dec);
  const said = (m: Metric): string => (m === 'reps' ? t('mc_str_unit_reps') : m === 'time' ? 's' : m === 'distance' ? 'm' : unit);
  const figure = (m: Metric, x: Mark) => (m === 'best' ? `${kg(Number(x.set.weight_kg))} ${unit} × ${x.set.reps}` : m === 'e1rm' ? fmtDecimal(desdeKg(x.v, unit), 0) : m === 'weight' ? kg(x.v) : String(x.v));
  const whole = (m: Metric, x: Mark) => (m === 'best' ? figure(m, x) : m === 'weight' ? `${figure(m, x)} ${unit} × ${x.set.reps}` : `${figure(m, x)} ${said(m)}`);

  const used = !periods ? null : period !== undefined ? period : shortestPeriod(all.map((x) => x.date));
  const seen = all.filter((x) => x.date >= sinceOf(used));
  const last = seen[seen.length - 1], first = seen[0];
  const step = (x: Mark) => (metric === 'e1rm' ? Math.round(desdeKg(x.v, unit)) : metric === 'weight' ? desdeKg(x.v, unit) : x.v);
  const diff = last && metric !== 'best' ? +(step(last) - step(first)).toFixed(2) : 0;

  return (
    <>
      {machines.length > 1 && (
        <select className="ap-input mb-2" value={on} aria-label={t('mc_str_machine_label')} onChange={(e) => setMachine(e.target.value)}>
          {machines.map((m) => <option key={m.key} value={m.key}>{m.label || t('mc_str_machine_none')}</option>)}
        </select>
      )}
      <div className="ex-card">
        {!last ? <p className="ap-sub">{t('mc_sp_need_2_period')}</p> : (
          <>
            <p className="ex-now"><strong>{figure(metric, last)}</strong>{metric !== 'best' && ` ${said(metric)}`}{suffix && ` ${suffix}`}</p>
            <p className="ap-sub">{t('ap_ex_last', { date: day(last.date) })}{diff !== 0 && ` · ${t(diff > 0 ? 'ap_ex_more' : 'ap_ex_less', { n: `${fmtDecimal(Math.abs(diff), 2)} ${said(metric)}`, date: day(first.date) })}`}</p>
            {seen.length > 1
              ? <TrendLine unit={said(metric)} data={seen.map((x) => ({ label: day(x.date), v: metric === 'best' || metric === 'weight' || metric === 'e1rm' ? desdeKg(x.v, unit) : x.v, ...(metric === 'best' && { text: `${kg(Number(x.set.weight_kg))}×${x.set.reps}` }) }))} />
              : <p className="ex-one">{t('ap_str_one_more')}</p>}
          </>
        )}
        {metrics.length > 1 && (
          <div className="ap-chips ap-chips--fit ap-chips--in" role="group" aria-label={t('ap_ex_progress')}>
            {metrics.map((m) => <button key={m} type="button" aria-pressed={metric === m} onClick={() => setPicked(m)}>{t(`ap_ex_m_${m}`)}</button>)}
          </div>
        )}
        <p className="ap-sub ex-is">{t(`ap_ex_m_${metric}_is`)}</p>
      </div>
      {periods && new Set(own.map((r) => r.session_date)).size > 1 && <PeriodChips value={used} onChange={setPeriod} />}

      <h2 className="ap-h2 ex-head"><i aria-hidden className="ri-trophy-line" />{t('ap_ex_records')}</h2>
      <dl className="ap-list ex-records">
        {metrics.map((m) => { const r = recordOf(marksOf(own, m)); return r && <div key={m}><dt>{t(`ap_ex_m_${m}`)}<small>{day(r.date)}</small></dt><dd>{whole(m, r)}</dd></div>; })}
      </dl>
    </>
  );
}
