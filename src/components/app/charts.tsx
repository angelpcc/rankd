import { useTranslation } from 'react-i18next';
import { Bar, BarChart, Cell, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PERIODS } from '@/lib/periods';

// Los dos gráficos de la app: una línea para lo que evoluciona y barras para
// lo que se acumula. Blanco sobre gris; el color se guarda para los avisos.

export interface ChartPoint { label: string; v: number }

const AXIS = { tickLine: false, axisLine: false, tick: { fill: 'var(--muted)', fontSize: 12 } } as const;
const TIP = {
  contentStyle: { background: 'var(--raised)', border: 0, borderRadius: 8, fontSize: 14, color: 'var(--text)' },
  labelStyle: { color: 'var(--muted)' }, itemStyle: { color: 'var(--text)' }, separator: '',
};
const useLocale = () => (useTranslation().i18n.language === 'en' ? 'en-GB' : 'es-ES');

/** Evolución de una cifra. `goal` pinta la meta como una línea discontinua. */
export function TrendLine({ data, unit, goal }: { data: ChartPoint[]; unit: string; goal?: number | null }) {
  const locale = useLocale();
  // Escala en números redondos: de 5 en 5, o de 1 en 1 si se mueve poco.
  const all = [...data.map((p) => p.v), ...(goal != null ? [goal] : [])];
  const [lo, hi] = [Math.min(...all), Math.max(...all)];
  const step = hi - lo > 8 || (hi === lo && hi > 20) ? 5 : 1;
  const from = Math.max(0, (Math.ceil(lo / step) - 1) * step);
  const to = (Math.floor(hi / step) + 1) * step;
  return (
    <div style={{ height: 190 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 12, left: -18, bottom: 0 }}>
          <XAxis dataKey="label" {...AXIS} minTickGap={28} />
          <YAxis domain={[from, to]} ticks={[from, (from + to) / 2, to]} tickFormatter={(v: number) => v.toLocaleString(locale)} width={48} {...AXIS} />
          <Tooltip {...TIP} cursor={{ stroke: 'var(--line-2)' }} formatter={(v: number) => [`${v.toLocaleString(locale)} ${unit}`, '']} />
          {goal != null && <ReferenceLine y={goal} stroke="var(--muted)" strokeDasharray="4 5" />}
          <Line type="monotone" dataKey="v" stroke="var(--text)" strokeWidth={2.5} dot={data.length < 16 ? { r: 3.5, fill: 'var(--text)', strokeWidth: 0 } : false} activeDot={{ r: 6, fill: 'var(--text)', strokeWidth: 0 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Cantidades por semana o por sesión. La última, en blanco. */
export function TrendBars({ data, unit }: { data: ChartPoint[]; unit: string }) {
  const locale = useLocale();
  return (
    <div style={{ height: 190 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 4, left: -18, bottom: 0 }}>
          <XAxis dataKey="label" {...AXIS} minTickGap={16} />
          <YAxis allowDecimals={false} tickCount={4} width={48} {...AXIS} />
          <Tooltip {...TIP} cursor={{ fill: 'var(--line)' }} formatter={(v: number) => [`${v.toLocaleString(locale)} ${unit}`, '']} />
          <Bar dataKey="v" radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false}>
            {data.map((d, i) => <Cell key={i} fill={i === data.length - 1 ? 'var(--text)' : 'var(--muted)'} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** De cuándo a cuándo se mira un gráfico. */
export function PeriodChips({ value, onChange }: { value: number | null; onChange: (d: number | null) => void }) {
  const { t } = useTranslation();
  return (
    <div className="ap-chips ap-chips--fit mt-3" role="group" aria-label={t('mc_sp_period_label')}>
      {PERIODS.map(([d, k]) => <button key={k} type="button" aria-pressed={value === d} onClick={() => onChange(d)}>{t(k)}</button>)}
    </div>
  );
}
