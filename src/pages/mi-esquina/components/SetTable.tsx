import '../exercise.css';
import { useTranslation } from 'react-i18next';
import { fmtDecimal } from '@/lib/formatNumber';
import { desdeKg, type WeightUnit } from '@/lib/units';
import { fmtSetValue } from '../lib/dayPlan';
import type { TrackingMode, WeightMode } from '../lib/exercises';
import { isDropStep } from '../lib/strength';

interface SetLine { n: string; weight: string; value: string }

interface Props {
  lines: SetLine[];
  unit: WeightUnit;
  mode: TrackingMode;
  /** De quién es ese peso: de los dos lados, de uno, o el lastre. */
  weightMode?: WeightMode;
}

/** Las series de un ejercicio en una tabla: serie, peso y repeticiones. */
export default function SetTable({ lines, unit, mode, weightMode }: Props) {
  const { t } = useTranslation();
  const whose = weightMode === 'per_side' ? 'ap_str_side' : weightMode === 'per_dumbbell' ? 'ap_str_hand' : weightMode === 'bodyweight' && lines.some((l) => l.weight) ? 'ap_str_extra' : null;
  return (
    <table className="ex-sets">
      <thead>
        <tr>
          <th scope="col">{t('ap_str_set')}</th>
          <th scope="col">{unit}{whose && <small> {t(whose)}</small>}</th>
          <th scope="col">{t(mode === 'reps' ? 'mc_str_unit_reps' : mode === 'time' ? 'ap_ex_col_time' : 'ap_ex_col_distance')}</th>
        </tr>
      </thead>
      <tbody>{lines.map((l, i) => <tr key={i}><td>{l.n}</td><td>{l.weight || '–'}</td><td>{l.value}</td></tr>)}</tbody>
    </table>
  );
}

interface Done { set_number: number; reps: number; reps_max?: number | null; weight_kg: number | string; drop_step?: number | null }

/** Las series ya hechas. Las bajadas de peso van con su serie, sin número propio. */
export function DoneSets({ sets, unit, mode, weightMode }: Omit<Props, 'lines'> & { sets: Done[] }) {
  const { t } = useTranslation();
  let n = 0;
  const lines = [...sets].sort((a, b) => a.set_number - b.set_number || (a.drop_step ?? 1) - (b.drop_step ?? 1)).map((s) => ({
    n: isDropStep(s) ? '↓' : String(++n),
    weight: Number(s.weight_kg) > 0 ? fmtDecimal(desdeKg(Number(s.weight_kg), unit), 2) : '',
    value: mode === 'reps' ? fmtSetValue({ repsMin: s.reps, repsMax: s.reps_max ?? undefined }, t) : String(s.reps),
  }));
  return <SetTable lines={lines} unit={unit} mode={mode} weightMode={weightMode} />;
}
