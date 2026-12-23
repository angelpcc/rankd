import { useTranslation } from 'react-i18next';
import type { WeightUnit } from '@/lib/units';
import type { TrackingMode, WeightMode } from '../lib/exercises';

export interface SetLine { n: string; weight: string; value: string }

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
