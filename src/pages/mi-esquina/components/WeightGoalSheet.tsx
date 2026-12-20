import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { fmtDecimal } from '@/lib/formatNumber';
import { isoOf } from '@/lib/week';
import BottomSheet from '@/components/base/BottomSheet';
import { Field, Switch } from '@/components/app/ui';

export interface WeightGoal {
  target: number | null;
  /** Categoría, si el objetivo es dar un peso. */
  label: string | null;
  /** Día del pesaje. */
  date: string | null;
  water: number;
}

interface Props {
  profileId: string;
  goal: WeightGoal;
  isPro: boolean;
  onClose: () => void;
  onSaved: (g: WeightGoal) => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

/** "Ligero (-63,5 kg)" → "63,5". */
const limitIn = (s: string) => s.match(/(\d{2,3}(?:[.,]\d+)?)\s*kg/i)?.[1] ?? '';

/** El objetivo: un peso al que llegar, o una categoría y el día del pesaje. */
export default function WeightGoalSheet({ profileId, goal, isPro, onClose, onSaved, showToast }: Props) {
  const { t } = useTranslation();
  const [kind, setKind] = useState<'body' | 'weighin'>(goal.date || goal.label ? 'weighin' : goal.target !== null ? 'body' : isPro ? 'weighin' : 'body');
  const [label, setLabel] = useState(goal.label ?? '');
  const [target, setTarget] = useState(goal.target !== null ? fmtDecimal(goal.target, 2) : '');
  const [date, setDate] = useState(goal.date && goal.date >= isoOf(new Date()) ? goal.date : '');
  const [saving, setSaving] = useState(false);

  // La categoría de la ficha, para no volver a escribirla.
  const blank = isPro && !goal.label && goal.target === null;
  useEffect(() => {
    if (!blank) return;
    let alive = true;
    supabase.from('fighters').select('weight_class').eq('profile_id', profileId).maybeSingle().then(({ data }) => {
      const c = (data as { weight_class?: string | null } | null)?.weight_class;
      if (!alive || !c) return;
      setLabel((x) => x || c);
      setTarget((x) => x || limitIn(c));
    });
    return () => { alive = false; };
  }, [blank, profileId]);

  const kg = parseFloat(target.replace(',', '.'));
  const ok = !target.trim() || (kg >= 20 && kg <= 250);

  const save = async () => {
    const fight = kind === 'weighin';
    const next: WeightGoal = { target: target.trim() ? kg : null, label: (fight && label.trim()) || null, date: (fight && date) || null, water: goal.water };
    setSaving(true);
    // Con un objetivo físico se limpian categoría y fecha: si quedaran, se
    // seguirían contando días para un pesaje que ya no existe.
    const { error } = await supabase.from('nutrition_goals').upsert({
      fighter_profile_id: profileId, target_weight_kg: next.target, daily_water_goal_ml: goal.water,
      weight_class_label: next.label, weigh_in_date: next.date, updated_at: new Date().toISOString(),
    }, { onConflict: 'fighter_profile_id' });
    setSaving(false);
    if (error) { showToast(t('error_save'), 'error'); return; }
    onSaved(next);
    showToast(t('mc_ci_saved'));
  };

  return (
    <BottomSheet open onClose={onClose} title={t('mc_w_modal_hobby')}
      footer={<button type="button" className="rk-cta w-full" disabled={saving || !ok} onClick={save}>{saving ? t('mc_saving') : t('mc_save')}</button>}>
      <Switch<'body' | 'weighin'> value={kind} onChange={setKind} label={t('mc_w_kind_label')}
        items={[{ id: 'weighin', label: t('mc_w_kind_weighin') }, { id: 'body', label: t('mc_w_kind_body') }]} />
      <div className="space-y-4 mt-4">
        {kind === 'weighin' && (
          <Field label={t('mc_w_class_label')}>
            <input className="ap-input" value={label} maxLength={40} placeholder={t('mc_w_class_ph')} onChange={(e) => { setLabel(e.target.value); const n = limitIn(e.target.value); if (n) setTarget(n); }} />
          </Field>
        )}
        <div className={kind === 'weighin' ? 'grid grid-cols-2 gap-3' : ''}>
          <Field label={t(kind === 'weighin' ? 'ap_w_limit' : 'mc_w_target_hobby')}>
            <input className="ap-input" inputMode="decimal" value={target} placeholder="70" onChange={(e) => setTarget(e.target.value.replace(/[^\d.,]/g, '').slice(0, 6))} />
          </Field>
          {kind === 'weighin' && (
            <Field label={t('mc_w_weigh_in_date')}>
              <input type="date" className="ap-input" value={date} min={isoOf(new Date())} onChange={(e) => setDate(e.target.value)} />
            </Field>
          )}
        </div>
        <p className="ap-sub">{t(kind === 'weighin' ? 'mc_w_health_note' : 'mc_w_hint_hobby')}</p>
      </div>
    </BottomSheet>
  );
}
