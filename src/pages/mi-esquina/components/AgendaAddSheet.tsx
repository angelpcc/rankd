import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import BottomSheet from '@/components/base/BottomSheet';
import { Field, Item, Stepper } from '@/components/app/ui';
import {
  ACTIVITY_KINDS, MEAL_SLOTS, activityKindCfg, computePace, paceLabel, paceToSec,
  type ActivityPayload, type DayPlanItem, type DayPlanKind, type MealSlot,
} from '../lib/dayPlan';

type Kind = Exclude<DayPlanKind, 'strength'>;

interface Props {
  /** "sábado 19 de diciembre": a qué día se añade. */
  when: string;
  onClose: () => void;
  /** Fuerza tiene su propio planificador por pasos. */
  onStrength: () => void;
  onSubmit: (kind: Kind, payload: DayPlanItem['payload']) => Promise<void>;
}

const MAIN_KINDS = ['correr', 'boxeo', 'cinta', 'bici', 'caminar', 'cuerda'];

/** Añadir al plan: primero qué, y después solo lo que pide eso. */
export default function AgendaAddSheet({ when, onClose, onStrength, onSubmit }: Props) {
  const { t } = useTranslation();
  const [kind, setKind] = useState<Kind | null>(null);
  const [saving, setSaving] = useState(false);
  const [act, setAct] = useState('correr');
  const [allActs, setAllActs] = useState(false);
  const [min, setMin] = useState(30);
  const [km, setKm] = useState('');
  const [pace, setPace] = useState('');
  const [meters, setMeters] = useState('');
  const [rounds, setRounds] = useState('');
  const [roundSec, setRoundSec] = useState('');
  const [slot, setSlot] = useState<MealSlot>('comida');
  const [text, setText] = useState('');
  const [time, setTime] = useState('');

  if (!kind) {
    return (
      <BottomSheet open onClose={onClose} title={t('ap_ag_add')}>
        <p className="ap-sub mb-4 first-letter:uppercase">{when}</p>
        <div className="ap-list ap-list--raised">
          <Item icon="ri-weight-line" label={t('mc_dp_kind_strength')} hint={t('ap_ag_add_strength')} onClick={onStrength} />
          <Item icon="ri-run-line" label={t('ap_ag_cardio')} hint={t('ap_ag_add_activity')} onClick={() => setKind('activity')} />
          <Item icon="ri-restaurant-line" label={t('mc_ql_meal')} onClick={() => setKind('meal')} />
          <Item icon="ri-capsule-line" label={t('mc_dp_form_supp_name')} onClick={() => setKind('supplement')} />
          <Item icon="ri-sticky-note-line" label={t('ap_ag_note')} hint={t('ap_ag_add_note')} onClick={() => setKind('note')} />
        </div>
      </BottomSheet>
    );
  }

  const fields = activityKindCfg(act).fields;
  const num = (v: string) => Number(v.replace(',', '.').replace(/[^\d.]/g, '')) || 0;
  const autoPace = computePace(min || undefined, num(km) || undefined);
  const ready = kind === 'activity' || text.trim().length > 0;

  const submit = async () => {
    if (!ready || saving) return;
    setSaving(true);
    let payload: DayPlanItem['payload'];
    if (kind === 'activity') {
      const p: ActivityPayload = { kind: act };
      if (min) p.duration_min = min;
      if (fields.includes('distance_km') && num(km)) p.distance_km = num(km);
      const secs = fields.includes('pace') ? (pace ? paceToSec(pace) : autoPace) : 0;
      if (secs) p.pace_sec_per_km = secs;
      if (fields.includes('meters') && num(meters)) p.meters = Math.round(num(meters));
      if (fields.includes('rounds') && num(rounds)) p.rounds = Math.round(num(rounds));
      if (fields.includes('round_duration') && num(roundSec)) p.round_duration_sec = Math.round(num(roundSec));
      payload = p;
    } else if (kind === 'meal') payload = { slot, text: text.trim() };
    else if (kind === 'supplement') payload = { name: text.trim(), ...(time ? { time } : {}) };
    else payload = { text: text.trim() };
    await onSubmit(kind, payload);
    setSaving(false);
  };

  const input = (label: string, value: string, set: (v: string) => void, mode: 'decimal' | 'text' = 'decimal', ph = '') => (
    <Field label={label}><input className="ap-input" inputMode={mode} value={value} placeholder={ph} onChange={(e) => set(e.target.value)} /></Field>
  );
  const extra = fields.filter((f) => f !== 'incline');
  const titles: Record<Kind, string> = { activity: t('ap_ag_cardio'), meal: t('mc_ql_meal'), supplement: t('mc_dp_form_supp_name'), note: t('ap_ag_note') };

  return (
    <BottomSheet open onClose={onClose} onBack={() => setKind(null)} title={titles[kind]}
      footer={<button type="button" className="rk-cta w-full" disabled={!ready || saving} onClick={submit}>{saving ? t('mc_saving') : t('mc_dp_form_save')}</button>}>
      <div className="space-y-6">
        {kind === 'activity' && (
          <>
            <div className="ap-chips">
              {ACTIVITY_KINDS.filter((a) => allActs || MAIN_KINDS.includes(a.value) || a.value === act).map((a) => (
                <button key={a.value} type="button" aria-pressed={act === a.value} onClick={() => setAct(a.value)}>{t(a.labelKey)}</button>
              ))}
              {!allActs && <button type="button" onClick={() => setAllActs(true)}>{t('ap_more_kinds')}</button>}
            </div>
            <Stepper label={t('ap_minutes')} unit="min" value={min} step={5} min={0} max={600} onChange={setMin} />
            {extra.length > 0 && (
              <details className="ap-fold">
                <summary>{t('ap_more_data')}</summary>
                <div className="grid grid-cols-2 gap-3 pt-3">
                  {fields.includes('distance_km') && input(t('mc_av_field_km'), km, setKm)}
                  {fields.includes('pace') && input(t('mc_av_field_pace'), pace, setPace, 'text', autoPace ? paceLabel(autoPace) : '5:30')}
                  {fields.includes('meters') && input(t('mc_av_field_meters'), meters, setMeters)}
                  {fields.includes('rounds') && input(t('mc_av_field_rounds'), rounds, setRounds)}
                  {fields.includes('round_duration') && input(t('mc_av_field_round_dur'), roundSec, setRoundSec)}
                </div>
              </details>
            )}
          </>
        )}
        {kind === 'meal' && (
          <div className="ap-chips">
            {MEAL_SLOTS.map((s) => <button key={s.value} type="button" aria-pressed={slot === s.value} onClick={() => setSlot(s.value)}>{t(s.labelKey)}</button>)}
          </div>
        )}
        {kind !== 'activity' && (
          <input className="ap-input" autoFocus value={text} maxLength={kind === 'note' ? 280 : 160} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void submit(); }}
            aria-label={titles[kind]} placeholder={t(kind === 'meal' ? 'mc_dp_form_meal_ph' : kind === 'supplement' ? 'mc_dp_form_supp_ph' : 'mc_dp_form_note_ph')} />
        )}
        {kind === 'supplement' && <Field label={t('mc_dp_form_supp_time')}><input type="time" className="ap-input" value={time} onChange={(e) => setTime(e.target.value)} /></Field>}
      </div>
    </BottomSheet>
  );
}
