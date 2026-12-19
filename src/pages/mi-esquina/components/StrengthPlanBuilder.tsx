import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import BottomSheet from '@/components/base/BottomSheet';
import { MUSCLE_GROUPS, exercisesByGroup, trackingModeOf, weightModeOf, type MuscleGroup } from '../lib/exercises';
import { parseRepsInput } from '../lib/repsInput';
import type { ExerciseSpec } from '../lib/dayPlan';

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
const FIRST = 5;

/**
 * Programar fuerza, por pasos. Con decir qué músculos tocan ya se puede guardar;
 * los ejercicios, y luego sus series, son para quien los tenga decididos.
 */
export default function StrengthPlanBuilder({ fighterProfileId, when, onClose, onBack, onSave }: Props) {
  const { t, i18n } = useTranslation();
  const lang: 'es' | 'en' = i18n.language === 'en' ? 'en' : 'es';
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [groups, setGroups] = useState<MuscleGroup[]>([]);
  const [picked, setPicked] = useState<Map<string, Draft>>(new Map());
  const [query, setQuery] = useState('');
  const [all, setAll] = useState<MuscleGroup[]>([]);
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

  const lists = useMemo(() => {
    const q = norm(query);
    return groups.map((g) => {
      const pool = exercisesByGroup(g, lang);
      const found = q ? pool.filter((x) => norm(x).includes(q)) : pool;
      return { group: g, names: q || all.includes(g) ? found : found.slice(0, FIRST), more: !q && !all.includes(g) && found.length > FIRST };
    }).filter((l) => l.names.length > 0);
  }, [groups, query, all, lang]);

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
        <>
          <input type="search" className="ap-input mb-5" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('mc_str_pick_exercise')} aria-label={t('mc_str_pick_exercise')} />
          <div className="space-y-5">
            {lists.map((l) => (
              <div key={l.group}>
                <p className="ap-legend">{t(`mc_str_mg_${l.group}`)}</p>
                <div className="ap-list ap-list--raised">
                  {l.names.map((name) => (
                    <button key={name} type="button" className="ap-item" style={{ minHeight: 48 }} aria-pressed={picked.has(name)} onClick={() => toggleExercise(name, l.group)}>
                      <span className="ap-item-text"><span>{name}</span></span>
                      <i aria-hidden className={picked.has(name) ? 'ri-checkbox-circle-fill' : 'ri-checkbox-blank-circle-line'} style={{ fontSize: 22, color: picked.has(name) ? 'var(--text)' : 'var(--muted)' }} />
                    </button>
                  ))}
                </div>
                {l.more && <button type="button" className="ap-more mt-1" style={{ marginInline: 0 }} onClick={() => setAll((a) => [...a, l.group])}>{t('ap_ag_see_all')}</button>}
              </div>
            ))}
            {lists.length === 0 && query.trim() && (
              <button type="button" className="rk-nav-btn w-full" onClick={() => { toggleExercise(query.trim(), groups[0]); setQuery(''); }}>{t('ap_ag_use_name', { name: query.trim() })}</button>
            )}
          </div>
        </>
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
