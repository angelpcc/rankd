import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import { isMissingColumn, isMissingTable } from '@/lib/dbState';
import { addDays, isoOf } from '@/lib/week';
import BottomSheet from '@/components/base/BottomSheet';
import { BlockHead, Field, Item, Stepper } from '@/components/app/ui';
import { MUSCLE_GROUPS } from '../lib/exercises';
import DayPicks from './DayPicks';

interface Template {
  id: string; name: string; session_type: string; duration_min: number | null;
  use_count: number; days_of_week: number[] | null; muscle_group: string | null;
}
interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** Lunes de la semana en la que se aplican. */
  weekStart: Date;
  /** Elegir esta semana o la siguiente. */
  weekSwitch: ReactNode;
  onApplied?: () => void;
}

const TYPES = ['tecnica', 'fuerza', 'cardio', 'sparring', 'flexibilidad', 'recuperacion'];
/** Tipo de actividad más cercano al de la plantilla. */
const ACTIVITY: Record<string, string> = { sparring: 'boxeo', cardio: 'correr' };

/** Entrenos que se repiten: se guardan una vez y se ponen en la semana de un toque. */
export default function SavedTemplates({ profile, showToast, weekStart, weekSwitch, onApplied }: Props) {
  const { t } = useTranslation();
  const [items, setItems] = useState<Template[]>([]);
  const [open, setOpen] = useState<Template | null>(null);
  const [creating, setCreating] = useState(false);
  const [days, setDays] = useState<number[]>([]);
  const [name, setName] = useState('');
  const [type, setType] = useState('tecnica');
  const [duration, setDuration] = useState(60);
  const [muscle, setMuscle] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('workout_templates').select('*')
      .eq('fighter_profile_id', profile.id).order('use_count', { ascending: false }).order('created_at', { ascending: false });
    setItems(isMissingTable(error) ? [] : (data || []) as Template[]);
  }, [profile.id]);
  useEffect(() => { void load(); }, [load]);

  const toggleDay = (n: number) => setDays((p) => (p.includes(n) ? p.filter((d) => d !== n) : [...p, n]));

  const create = async () => {
    setBusy(true);
    const base = { fighter_profile_id: profile.id, name: name.trim(), session_type: type, duration_min: duration || null, intensity: 3, notes: null };
    const full = { ...base, days_of_week: days.length ? days : null, muscle_group: type === 'fuerza' && muscle ? muscle : null };
    let { data, error } = await supabase.from('workout_templates').insert(full).select().maybeSingle();
    if (error && isMissingColumn(error)) ({ data, error } = await supabase.from('workout_templates').insert(base).select().maybeSingle());
    setBusy(false);
    if (error || !data) { showToast(t('error_save'), 'error'); return; }
    setItems((p) => [data as Template, ...p]);
    setCreating(false);
    showToast(t('ap_pl_tpl_saved'));
  };

  const apply = async (tpl: Template) => {
    setBusy(true);
    const strength = tpl.session_type === 'fuerza';
    const { error } = await supabase.from('day_plan_items').insert(days.map((d) => ({
      fighter_profile_id: profile.id, plan_date: isoOf(addDays(weekStart, (d + 6) % 7)), source: 'template',
      kind: strength ? 'strength' : 'activity',
      payload: strength
        ? { groups: tpl.muscle_group ? [tpl.muscle_group] : [], exercises: tpl.name }
        : { kind: ACTIVITY[tpl.session_type] || 'otro', duration_min: tpl.duration_min || undefined, note: tpl.name },
    })));
    setBusy(false);
    if (error) { showToast(t('error_save'), 'error'); return; }
    void supabase.from('workout_templates').update({ use_count: tpl.use_count + 1 }).eq('id', tpl.id).then(() => load());
    showToast(t('mc_pl_tpl_applied', { n: days.length }));
    setOpen(null);
    onApplied?.();
  };

  const remove = async (tpl: Template) => {
    if (!window.confirm(t('ap_delete_ask', { what: tpl.name }))) return;
    setOpen(null);
    setItems((p) => p.filter((x) => x.id !== tpl.id));
    const { error } = await supabase.from('workout_templates').delete().eq('id', tpl.id);
    if (error) { showToast(t('error_save'), 'error'); void load(); }
  };

  const start = () => { setName(''); setType('tecnica'); setDuration(60); setMuscle(''); setDays([]); setCreating(true); };
  const about = (x: Template) => [t(`mc_st_${x.session_type}`, { defaultValue: x.session_type }),
    x.muscle_group && t(`mc_str_mg_${x.muscle_group}`, { defaultValue: x.muscle_group }), x.duration_min && `${x.duration_min} min`].filter(Boolean).join(' · ');

  return (
    <section>
      <BlockHead title={t('ap_pl_tpl_title')} />
      <div className="ap-list">
        {items.map((x) => <Item key={x.id} icon={x.session_type === 'fuerza' ? 'ri-weight-line' : 'ri-run-line'} label={x.name} hint={about(x)} onClick={() => { setDays(x.days_of_week || []); setOpen(x); }} />)}
        <Item icon="ri-add-line" label={t('ap_pl_tpl_new')} hint={items.length === 0 ? t('ap_pl_tpl_hint') : undefined} onClick={start} />
      </div>

      {open && (
        <BottomSheet open onClose={() => setOpen(null)} title={open.name}
          footer={<button type="button" className="rk-cta w-full" disabled={busy || days.length === 0} onClick={() => apply(open)}>{busy ? t('mc_saving') : t('ap_pl_confirm')}</button>}>
          <p className="ap-sub mb-5">{about(open)}</p>
          {weekSwitch}
          <p className="ap-legend">{t('mc_land_title')}</p>
          <DayPicks label={t('mc_land_title')} isOn={(n) => days.includes(n)} onPick={toggleDay} />
          <button type="button" className="ap-more mt-3" style={{ marginInline: 'auto', display: 'flex' }} onClick={() => remove(open)}>{t('ap_delete')}</button>
        </BottomSheet>
      )}

      <BottomSheet open={creating} onClose={() => setCreating(false)} title={t('ap_pl_tpl_new')}
        footer={<button type="button" className="rk-cta w-full" disabled={busy || !name.trim()} onClick={create}>{busy ? t('mc_saving') : t('mc_save')}</button>}>
        <div className="space-y-5">
          <Field label={t('ap_name')}><input className="ap-input" value={name} maxLength={60} placeholder={t('mc_rt_name_ph')} onChange={(e) => setName(e.target.value)} /></Field>
          <div className="ap-chips" role="group" aria-label={t('mc_rt_type')}>
            {TYPES.map((x) => <button key={x} type="button" aria-pressed={type === x} onClick={() => setType(x)}>{t(`mc_st_${x}`)}</button>)}
          </div>
          {type === 'fuerza' && (
            <div>
              <p className="ap-legend">{t('mc_rt_muscle_group')}</p>
              <div className="ap-chips">
                {MUSCLE_GROUPS.map((g) => <button key={g} type="button" aria-pressed={muscle === g} onClick={() => setMuscle(muscle === g ? '' : g)}>{t(`mc_str_mg_${g}`)}</button>)}
              </div>
            </div>
          )}
          <Stepper label={t('ap_minutes')} value={duration} onChange={setDuration} step={5} max={600} unit="min" />
          <div>
            <p className="ap-legend">{t('mc_land_title')}</p>
            <DayPicks label={t('mc_land_title')} isOn={(n) => days.includes(n)} onPick={toggleDay} />
          </div>
        </div>
      </BottomSheet>
    </section>
  );
}
