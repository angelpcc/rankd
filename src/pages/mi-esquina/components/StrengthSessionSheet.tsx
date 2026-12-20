import '../fuerza.css';
import { useTranslation } from 'react-i18next';
import BottomSheet from '@/components/base/BottomSheet';
import type { WeightUnit } from '@/lib/units';
import type { TrackingMode, WeightMode } from '../lib/exercises';
import { fmtSetCount, fmtSetValue, fmtWeight } from '../lib/dayPlan';
import { groupSeries } from '../lib/strength';
import type { PRHit } from '../lib/prs';
import { fmtDecimal } from '@/lib/formatNumber';

export interface SheetSet {
  id: string; set_number: number; reps: number; reps_max: number | null; weight_kg: number;
  notes: string | null; machine_label: string | null; drop_step: number | null;
}
export interface SheetExercise { exercise: string; label: string; sets: SheetSet[]; wm: WeightMode; tm: TrackingMode; prs: PRHit[] }

interface Props {
  title: string;
  sub: string;
  exercises: SheetExercise[];
  unit: WeightUnit;
  onClose: () => void;
  onRepeat: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/** Un entreno de fuerza ya hecho: qué se levantó, y repetirlo, cambiarlo o borrarlo. */
export default function StrengthSessionSheet({ title, sub, exercises, unit, onClose, onRepeat, onEdit, onDelete }: Props) {
  const { t } = useTranslation();

  const lines = (ex: SheetExercise): string[] => {
    const series = groupSeries(ex.sets);
    const one = (s: SheetSet) => [fmtSetValue({ repsMin: s.reps, repsMax: s.reps_max ?? undefined, value: s.reps, trackingMode: ex.tm }, t), fmtWeight(Number(s.weight_kg), ex.wm, t, unit)].filter(Boolean).join(' × ');
    const texts = series.map((s) => [one(s.main), ...s.drops.map(one)].join(' → '));
    // Todas iguales: una línea. Si no, cada serie en la suya.
    if (new Set(texts).size > 1 || series.some((s) => s.drops.length)) return texts.map((x, i) => `${i + 1}.  ${x}`);
    const f = series[0].main;
    return [[fmtSetCount(series.length, { repsMin: f.reps, repsMax: f.reps_max ?? undefined, value: f.reps, trackingMode: ex.tm }, t), fmtWeight(Number(f.weight_kg), ex.wm, t, unit)].filter(Boolean).join(' · ')];
  };
  const pr = (p: PRHit) => {
    const n = (x?: number | null) => fmtDecimal(Number(x ?? 0), 2);
    if (p.kind === 'weight') return t('mc_pr_weight', { v: n(p.value), prev: n(p.prev) });
    if (p.kind === 'reps_at_weight') return t('mc_pr_reps', { v: p.value, prev: p.prev, w: n(p.atWeight) });
    return t(p.kind === 'volume' ? 'mc_pr_volume' : p.kind === 'time' ? 'mc_pr_time' : 'mc_pr_distance', { v: n(p.value) });
  };

  return (
    <BottomSheet open onClose={onClose} title={title}
      footer={<button type="button" className="rk-cta w-full" onClick={onRepeat}>{t('ap_str_repeat')}</button>}>
      <p className="ap-sub mb-4">{sub}</p>
      <div className="ap-list ap-list--raised">
        {exercises.map((ex) => {
          const extra = [ex.sets.map((s) => s.machine_label?.trim()).find(Boolean), ex.sets.map((s) => s.notes?.trim()).find(Boolean)].filter(Boolean);
          return (
            <div key={ex.exercise} className="st-done">
              <p>{ex.label}</p>
              {lines(ex).map((l, i) => <span key={i}>{l}</span>)}
              {extra.map((x) => <small key={x}>{x}</small>)}
              {ex.prs.map((p, i) => <small key={i} data-pr><i aria-hidden className="ri-trophy-line" />{pr(p)}</small>)}
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-2 mt-4">
        <button type="button" className="rk-nav-btn" onClick={onEdit}>{t('ap_pl_edit')}</button>
        <button type="button" className="rk-nav-btn" onClick={onDelete}>{t('ap_delete')}</button>
      </div>
    </BottomSheet>
  );
}
