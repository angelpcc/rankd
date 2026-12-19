import '../agenda.css';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import { parseWeekPlanFromSpeech, type WeekPlanLine, type WeekPlanKind } from '@/lib/dictation';
import { addDays, isoOf, mondayOf } from '@/lib/week';
import BottomSheet from '@/components/base/BottomSheet';
import { BlockHead, Empty, Item, ScreenHead, Stepper, Switch } from '@/components/app/ui';
import PlanImport from './PlanImport';
import SavedCardios from './SavedCardios';
import SavedRoutines from './SavedRoutines';
import SavedTemplates from './SavedTemplates';
import TrainerPlanUpload from './TrainerPlanUpload';
import DayPicks from './DayPicks';
import { MUSCLE_GROUPS } from '../lib/exercises';
import { KIND_ORDER, KIND_META, ACTIVITY_KINDS, MEAL_SLOTS, summarizeItem, type DayPlanItem, type MealSlot } from '../lib/dayPlan';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** Se llama al añadir algo, para que la Agenda refresque. */
  onLogged?: () => void;
  onBack: () => void;
}

type WeekPick = 'this' | 'next';

interface ReviewRow {
  key: string; day: number; kind: WeekPlanKind; text: string;
  groups: string[]; actKind: string; duration?: number; slot: MealSlot;
}

function lineToRow(l: WeekPlanLine, i: number): ReviewRow {
  const p = l.payload as Record<string, unknown>;
  return {
    key: `${i}-${Math.random().toString(36).slice(2, 7)}`,
    day: l.day,
    kind: l.kind,
    text: String(p.note || p.text || p.name || p.exercises || ''),
    groups: Array.isArray(p.groups) ? (p.groups as string[]) : [],
    actKind: typeof p.kind === 'string' ? p.kind : ACTIVITY_KINDS[0].value,
    duration: typeof p.duration_min === 'number' ? p.duration_min : undefined,
    slot: (p.slot as MealSlot) || 'comida',
  };
}

/** Null = le falta algo (músculos o texto) y no se puede guardar. */
function rowToPayload(r: ReviewRow): Record<string, unknown> | null {
  const text = r.text.trim();
  switch (r.kind) {
    case 'strength': return r.groups.length ? { groups: r.groups, ...(text ? { exercises: text } : {}) } : null;
    case 'activity': return { kind: r.actKind, ...(r.duration ? { duration_min: r.duration } : {}), ...(text ? { note: text } : {}) };
    case 'meal': return text ? { slot: r.slot, text } : null;
    case 'supplement': return text ? { name: text } : null;
    default: return text ? { text } : null;
  }
}

/** Planificar: pegar o dictar un plan y, debajo, lo que ya tienes guardado. */
export default function PlanificarPanel({ profile, showToast, onLogged, onBack }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  // En fin de semana ya se planifica la que viene.
  const [week, setWeek] = useState<WeekPick>([0, 6].includes(new Date().getDay()) ? 'next' : 'this');
  const weekStart = addDays(mondayOf(new Date()), week === 'next' ? 7 : 0);
  const weekSwitch = <Switch<WeekPick> value={week} onChange={setWeek} items={[{ id: 'this', label: t('ap_this_week') }, { id: 'next', label: t('ap_pl_next_week') }]} />;
  const [rows, setRows] = useState<ReviewRow[] | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const dateOf = (dow: number) => addDays(weekStart, (dow + 6) % 7);
  const read = (txt: string) => setRows(parseWeekPlanFromSpeech(txt).map(lineToRow));
  const patch = (key: string, p: Partial<ReviewRow>) => setRows((rs) => rs && rs.map((r) => (r.key === key ? { ...r, ...p } : r)));

  const confirm = async () => {
    const ready = (rows || []).map((r) => ({ r, payload: rowToPayload(r) })).filter((x) => x.payload);
    if (ready.length === 0) return;
    setSaving(true);
    const { error } = await supabase.from('day_plan_items').insert(ready.map(({ r, payload }) => ({
      fighter_profile_id: profile.id, plan_date: isoOf(dateOf(r.day)), kind: r.kind, payload, source: 'manual',
    })));
    setSaving(false);
    if (error) { showToast(t('error_save'), 'error'); return; }
    showToast(t('mc_pl_added', { n: ready.length }));
    setRows(null);
    onLogged?.();
    onBack();
  };

  // ── Revisar lo entendido antes de guardar ──
  if (rows) {
    const edit = rows.find((r) => r.key === editing);
    return (
      <>
        <ScreenHead title={t('ap_pl_review')} sub={t('mc_pl_review_sub')} onBack={() => setRows(null)} />
        {rows.length > 0 && weekSwitch}
        {rows.length === 0 && <Empty icon="ri-file-search-line" title={t('ap_pl_none')} text={t('mc_pl_review_none')} action={t('mc_pl_back')} onAction={() => setRows(null)} />}
        {[1, 2, 3, 4, 5, 6, 0].map((dow) => {
          const list = rows.filter((r) => r.day === dow);
          return list.length > 0 && (
            <section key={dow}>
              <BlockHead title={<span className="inline-block first-letter:uppercase">{dateOf(dow).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' })}</span>} />
              <div className="ap-list">
                {list.map((r) => {
                  const payload = rowToPayload(r);
                  return (
                    <Item key={r.key} icon={KIND_META[r.kind].icon} onClick={() => setEditing(r.key)}
                      label={payload ? summarizeItem({ kind: r.kind, payload } as unknown as DayPlanItem, t) : t(KIND_META[r.kind].labelKey)}
                      hint={payload ? (r.kind === 'strength' || r.kind === 'activity') && r.text.trim() : t('ap_pl_missing')} />
                  );
                })}
              </div>
            </section>
          );
        })}
        {rows.length > 0 && <button type="button" className="rk-cta w-full mt-5" disabled={saving || !rows.some(rowToPayload)} onClick={confirm}>{saving ? t('mc_saving') : t('ap_pl_confirm')}</button>}

        {edit && (
          <BottomSheet open onClose={() => setEditing(null)} title={t('ap_pl_edit')}
            footer={<button type="button" className="rk-cta w-full" onClick={() => setEditing(null)}>{t('ap_pl_ready')}</button>}>
            <div className="space-y-5">
              <div className="ap-chips" role="group" aria-label={t('mc_rt_type')}>
                {KIND_ORDER.map((k) => <button key={k} type="button" aria-pressed={edit.kind === k} onClick={() => patch(edit.key, { kind: k })}>{t(KIND_META[k].labelKey)}</button>)}
              </div>
              <DayPicks label={t('mc_rt_days')} isOn={(n) => edit.day === n} onPick={(n) => patch(edit.key, { day: n })} />
              {edit.kind === 'strength' && (
                <div className="ap-chips" role="group" aria-label={t('mc_rt_muscle_group')}>
                  {MUSCLE_GROUPS.map((g) => (
                    <button key={g} type="button" aria-pressed={edit.groups.includes(g)}
                      onClick={() => patch(edit.key, { groups: edit.groups.includes(g) ? edit.groups.filter((x) => x !== g) : [...edit.groups, g] })}>{t(`mc_str_mg_${g}`)}</button>
                  ))}
                </div>
              )}
              {edit.kind === 'activity' && (
                <>
                  <select className="ap-input" value={edit.actKind} aria-label={t('mc_imp_which_activity')} onChange={(e) => patch(edit.key, { actKind: e.target.value })}>
                    {ACTIVITY_KINDS.map((a) => <option key={a.value} value={a.value}>{t(a.labelKey)}</option>)}
                  </select>
                  <Stepper label={t('ap_minutes')} value={edit.duration || 0} onChange={(v) => patch(edit.key, { duration: v || undefined })} step={5} max={600} unit="min" />
                </>
              )}
              {edit.kind === 'meal' && (
                <div className="ap-chips">
                  {MEAL_SLOTS.map((s) => <button key={s.value} type="button" aria-pressed={edit.slot === s.value} onClick={() => patch(edit.key, { slot: s.value })}>{t(s.labelKey)}</button>)}
                </div>
              )}
              <input className="ap-input" value={edit.text} maxLength={200} onChange={(e) => patch(edit.key, { text: e.target.value })} aria-label={t('ap_ag_note')}
                placeholder={t(edit.kind === 'supplement' ? 'mc_dp_form_supp_ph' : edit.kind === 'meal' ? 'mc_dp_form_meal_ph' : edit.kind === 'strength' ? 'mc_dp_form_exercises_ph' : 'mc_dp_form_note_ph')} />
              <button type="button" className="ap-more" style={{ marginInline: 'auto', display: 'flex' }} onClick={() => { setRows(rows.filter((r) => r.key !== edit.key)); setEditing(null); }}>{t('mc_pl_line_remove')}</button>
            </div>
          </BottomSheet>
        )}
      </>
    );
  }

  return (
    <>
      <ScreenHead title={t('mc_ag_routines')} sub={t('ap_pl_sub')} onBack={onBack} />
      {/* Una sola puerta para meter un plan: él mismo reconoce de qué tipo es. */}
      <PlanImport profile={profile} showToast={showToast} onImported={onLogged} onWeekText={read} onMealsText={read} weekStart={weekStart} weekSwitch={weekSwitch} />
      <SavedRoutines profile={profile} showToast={showToast} onChanged={onLogged} />
      <SavedCardios profile={profile} showToast={showToast} onChanged={onLogged} />
      <SavedTemplates profile={profile} showToast={showToast} weekStart={weekStart} weekSwitch={weekSwitch} onApplied={onLogged} />
      <TrainerPlanUpload profile={profile} showToast={showToast} />
    </>
  );
}
