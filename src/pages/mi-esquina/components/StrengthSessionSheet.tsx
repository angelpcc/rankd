import '../fuerza.css';
import { useTranslation } from 'react-i18next';
import BottomSheet from '@/components/base/BottomSheet';
import type { WeightUnit } from '@/lib/units';
import type { TrackingMode, WeightMode } from '../lib/exercises';
import { prText, type PRHit } from '../lib/prs';
import { DoneSets } from './SetTable';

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
              <DoneSets sets={ex.sets} unit={unit} mode={ex.tm} weightMode={ex.wm} />
              {extra.map((x) => <small key={x}>{x}</small>)}
              {ex.prs.map((p, i) => <small key={i} data-pr><i aria-hidden className="ri-trophy-line" />{prText(p, t, unit)}</small>)}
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
