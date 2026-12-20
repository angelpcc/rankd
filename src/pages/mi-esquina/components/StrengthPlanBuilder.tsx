import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import BottomSheet from '@/components/base/BottomSheet';
import { MUSCLE_GROUPS, trackingModeOf, weightModeOf, type MuscleGroup } from '../lib/exercises';
import { parseRepsInput } from '../lib/repsInput';
import type { ExerciseSpec } from '../lib/dayPlan';
import ExercisePicker from './ExercisePicker';

interface Props {
  fighterProfileId: string;
  /** "sábado 19 de diciembre": el día que se programa. */
  when: string;
  onClose: () => void;
  onBack: () => void;
  onSave: (payload: { groups: string[]; exercises: ExerciseSpec[] }) => Promise<void>;
}

/** Lo previsto de un ejercicio. `reps` son segundos o metros si se mide así. */
interface Draft { group: MuscleGroup; sets: string; reps: string; kg: string; last?: string }

const norm = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');

/**
 * Programar fuerza, por pasos. Con decir qué músculos tocan ya se puede guardar;
 * los ejercicios, y luego sus series, son para quien los tenga decididos.
 */
export default function StrengthPlanBuilder({ fighterProfileId, when, onClose, onBack, onSave }: Props) {
  const { t } = useTranslation();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [groups, setGroups] = useState<MuscleGroup[]>([]);
  const [picked, setPicked] = useState<Map<string, Draft>>(new Map());
  const [saving, setSaving] = useState(false);

  const toggleGroup = (g: MuscleGroup) => {
    setGroups((prev) => (prev.includes(g) ? prev.filter((x) => x !== g) : MUSCLE_GROUPS.filter((x) => x === g || prev.includes(x))));
    setPicked((prev) => new Map([...prev].filter(([, d]) => d.group !== g)));
  };
  const toggleExercise = (name: string, group: MuscleGroup) => setPicked((prev) => {
    const next = new Map(prev);
    if (!next.delete(name)) next.set(name, { group, sets: '3', reps: trackingModeOf(name) === 'reps' ? '10' : trackingModeOf(name) === 'time' ? '30' : '20', kg: '' });
    return next;
  });
  const patch = (name: string, p: Partial<Draft>) => setPicked((prev) => new Map(prev).set(name, { ...prev.get(name)!, ...p }));

  // Al llegar a las series se rellenan con lo de la última vez.
  const names = [...picked.keys()].join('|');
  useEffect(() => {
    if (step !== 3 || !names) return;
    let alive = true;
    void Promise.all(names.split('|').map(async (name) => {
      const { data } = await supabase.from('strength_sets').select('session_date, reps, reps_max, weight_kg')
        .eq('fighter_profile_id', fighterProfileId).eq('exercise', norm(name)).order('session_date', { ascending: false }).limit(20);
      const rows = (data || []) as { session_date: string; reps: number; reps_max: number | null; weight_kg: number }[];
      const last = rows.filter((r) => r.session_date === rows[0].session_date);
      if (!alive || last.length === 0) return;
      const reps = last[0].reps_max && last[0].reps_max > last[0].reps ? `${last[0].reps}-${last[0].reps_max}` : String(last[0].reps);
      const kg = Math.max(...last.map((r) => Number(r.weight_kg) || 0));
      setPicked((prev) => {
        const cur = prev.get(name);
        if (!cur || cur.last) return prev;
        return new Map(prev).set(name, { ...cur, sets: String(last.length), reps, kg: kg ? String(kg) : '', last: `${last.length}×${reps}${kg ? ` · ${kg} kg` : ''}` });
      });
    }));
    return () => { alive = false; };
  }, [step, names, fighterProfileId]);

  const save = async () => {
    setSaving(true);
    const exercises = [...picked].map(([name, d]): ExerciseSpec => {
      const tracking = trackingModeOf(name);
      const spec: ExerciseSpec = { name, sets: Math.max(1, parseInt(d.sets, 10) || 1), weight_mode: weightModeOf(name), tracking_mode: tracking };
      const kg = parseFloat(d.kg.replace(',', '.'));
      if (kg > 0) spec.weight_kg = kg;
      if (tracking === 'reps') {
        const r = parseRepsInput(d.reps);
        if (r?.reps) spec.reps_min = r.reps;
        if (r?.repsMax) spec.reps_max = r.repsMax;
      } else if (parseInt(d.reps, 10) > 0) spec.value = parseInt(d.reps, 10);
      return spec;
    });
    await onSave({ groups, exercises });
    setSaving(false);
  };

  const footer = (
    <div className="grid gap-2">
      {step === 2
        ? <button type="button" className="rk-cta w-full" disabled={picked.size === 0} onClick={() => setStep(3)}>{t('ap_ag_next')}{picked.size > 0 && ` (${picked.size})`}</button>
        : <button type="button" className="rk-cta w-full" disabled={saving || groups.length === 0} onClick={save}>{saving ? t('mc_saving') : t('mc_save')}</button>}
      {step === 1 && <button type="button" className="rk-nav-btn w-full" disabled={groups.length === 0} onClick={() => setStep(2)}>{t('ap_ag_add_ex')}</button>}
    </div>
  );

  return (
    <BottomSheet open onClose={onClose} onBack={step === 1 ? onBack : () => setStep(step === 3 ? 2 : 1)}
      title={t(step === 1 ? 'ap_ag_pick_what' : step === 2 ? 'ap_ag_pick_ex' : 'ap_ag_pick_sets')} footer={footer}>
      {step === 1 && (
        <>
          <p className="ap-sub mb-4">{t('mc_dp_kind_strength')} · {when}</p>
          <div className="ap-chips">
            {MUSCLE_GROUPS.map((g) => <button key={g} type="button" aria-pressed={groups.includes(g)} onClick={() => toggleGroup(g)}>{t(`mc_str_mg_${g}`)}</button>)}
          </div>
        </>
      )}

      {step === 2 && (
        <ExercisePicker groups={groups} isOn={(n) => picked.has(n)} onToggle={toggleExercise} />
      )}

      {step === 3 && (
        <div className="space-y-5">
          {[...picked].map(([name, d]) => {
            const tracking = trackingModeOf(name);
            const mode = weightModeOf(name);
            const cell = (label: string, value: string, key: 'sets' | 'reps' | 'kg', inputMode: 'numeric' | 'decimal' | 'text') => (
              <label>
                <input className="ap-input text-center" inputMode={inputMode} value={value} placeholder="–" onFocus={(e) => e.target.select()} onChange={(e) => patch(name, { [key]: e.target.value.slice(0, 7) })} />
                <small>{label}</small>
              </label>
            );
            return (
              <div key={name}>
                <p className="ap-h2" style={{ fontSize: 16 }}>{name}</p>
                <div className="ag-sets">
                  {cell(t('ap_sets'), d.sets, 'sets', 'numeric')}
                  {cell(t(tracking === 'time' ? 'ap_seconds' : tracking === 'distance' ? 'ap_meters' : 'ap_reps'), d.reps, 'reps', tracking === 'reps' ? 'text' : 'numeric')}
                  {cell(t(mode === 'per_side' ? 'ap_kg_side' : mode === 'per_dumbbell' ? 'ap_kg_dumbbell' : mode === 'bodyweight' ? 'ap_kg_extra' : 'ap_kg'), d.kg, 'kg', 'decimal')}
                </div>
                {d.last && <p className="ap-sub">{t('ap_ag_last', { what: d.last })}</p>}
              </div>
            );
          })}
        </div>
      )}
    </BottomSheet>
  );
}
