import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { writeDroppingMissingColumns } from '@/lib/dbState';
import { isoOf } from '@/lib/week';
import BottomSheet from '@/components/base/BottomSheet';
import { Field, Stepper } from '@/components/app/ui';
import { ACTIVITY_KINDS, activityKindCfg, computePace, paceLabel, paceToSec } from '../lib/dayPlan';
import { camposDe, usaHyrox, usaWod, type ActivityDetail } from '../lib/sportSpecs';
import DayChips from './DayChips';
import SportDetailFields from './SportDetailFields';

export interface ActSession {
  id: string;
  session_date: string;
  kind: string;
  duration_min: number;
  rounds: number | null;
  distance_km: number | null;
  pace_sec_per_km: number | null;
  meters: number | null;
  round_duration_sec: number | null;
  incline_percent: number | null;
  /** Pulso medio (migración 0047). */
  avg_hr?: number | null;
  /** Detalle propio del deporte (migración 0058). */
  detail?: ActivityDetail | null;
  note: string | null;
  created_at: string;
}

export interface ActivityStart {
  /** Sesión de la que se parte: para cambiarla (`edit`) o para repetirla hoy. */
  from?: ActSession;
  edit?: boolean;
  date?: string;
  kind?: string;
}

interface Props {
  profileId: string;
  start: ActivityStart;
  /** Lo último de cada tipo: los minutos de partida salen de ahí. */
  sessions: ActSession[];
  onClose: () => void;
  /** Días tocados: la Agenda los vuelve a cuadrar. */
  onSaved: (s: ActSession, days: string[]) => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

const MAIN = ['correr', 'boxeo', 'cinta', 'bici', 'caminar', 'cuerda'];
// Nadie sabe la inclinación MEDIA exacta de una sesión: se elige un nivel y se
// guarda el valor central del tramo.
const INCLINE = [['flat', 0, 0, 0.9], ['soft', 2, 1, 2.9], ['mid', 4, 3, 5.9], ['hard', 8, 6, 40]] as const;

/** Registrar una actividad: qué ha sido y cuánto. Lo demás es opcional. */
export default function ActivityForm({ profileId, start, sessions, onClose, onSaved, showToast }: Props) {
  const { t } = useTranslation();
  const known = start.from?.kind ?? (ACTIVITY_KINDS.some((k) => k.value === start.kind) ? start.kind : undefined);
  const minutesOf = (k: string) => sessions.find((s) => s.kind === k)?.duration_min || 30;
  const f = start.from;

  const [step, setStep] = useState<1 | 2>(known ? 2 : 1);
  const [kind, setKind] = useState(known || 'correr');
  const [all, setAll] = useState(false);
  const [date, setDate] = useState((start.edit && f?.session_date) || start.date || isoOf(new Date()));
  const [min, setMin] = useState(f?.duration_min ?? minutesOf(known || 'correr'));
  const [km, setKm] = useState(Number(f?.distance_km) || 0);
  const [meters, setMeters] = useState(Number(f?.meters) || 0);
  const [rounds, setRounds] = useState(Number(f?.rounds) || 0);
  const [roundSec, setRoundSec] = useState(Number(f?.round_duration_sec) || 0);
  const [pace, setPace] = useState('');
  const [incline, setIncline] = useState<number | null>(f?.incline_percent != null ? Number(f.incline_percent) : null);
  const [hr, setHr] = useState(Number(f?.avg_hr) || 0);
  const [note, setNote] = useState((start.edit && f?.note) || '');
  const [detail, setDetail] = useState<ActivityDetail | null>(f?.detail ?? null);
  const [saving, setSaving] = useState(false);

  const fields = activityKindCfg(kind).fields;
  const autoPace = computePace(min || undefined, km || undefined);
  const whole = usaHyrox(kind) || usaWod(kind);
  const ownFields = whole || camposDe(kind).length > 0;

  const pick = (k: string) => {
    if (k !== kind) { setMin(minutesOf(k)); setKm(0); setMeters(0); setRounds(0); setRoundSec(0); setPace(''); setIncline(null); setDetail(null); }
    setKind(k);
    setStep(2);
  };

  // Los que ya practicas, primero.
  const mine = [...new Set(sessions.map((s) => s.kind))];
  const first = [...new Set([...mine, ...MAIN])].slice(0, Math.max(MAIN.length, mine.length));
  const kinds = all ? ACTIVITY_KINDS : first.map((k) => activityKindCfg(k)).filter((c, i, a) => a.indexOf(c) === i);

  const save = async () => {
    if (saving) return;
    if (!min) { showToast(t('mc_av_need_duration'), 'error'); return; }
    setSaving(true);
    const has = (x: string, v: number) => ((fields as string[]).includes(x) && v ? v : null);
    const row: Record<string, unknown> = {
      fighter_profile_id: profileId, session_date: date, kind, duration_min: Math.round(min), note: note.trim() || null,
      rounds: has('rounds', Math.round(rounds)), distance_km: has('distance_km', km), meters: has('meters', Math.round(meters)),
      round_duration_sec: has('round_duration', Math.round(roundSec)),
      incline_percent: (fields as string[]).includes('incline') ? incline : null,
      avg_hr: hr ? Math.round(hr) : null,
      detail: ownFields && detail ? detail : null,
      // Sin ritmo escrito y sin cambiar ni minutos ni distancia, se respeta el que había.
      pace_sec_per_km: (fields as string[]).includes('pace')
        ? (pace ? paceToSec(pace) : start.edit && f && !f.distance_km && !km ? f.pace_sec_per_km : autoPace) || null : null,
    };
    // Se quitan SOLO las columnas que esta base no tenga, nunca todas.
    const required = ['session_date', 'kind', 'duration_min'];
    const editing = start.edit && f;
    const { result } = editing
      ? await writeDroppingMissingColumns([(({ fighter_profile_id: _own, ...patch }) => { void _own; return patch; })(row)], (rows) => supabase.from('activity_sessions').update(rows[0]).eq('id', f.id).select().maybeSingle(), required)
      : await writeDroppingMissingColumns([row], (rows) => supabase.from('activity_sessions').insert(rows).select().maybeSingle(), ['fighter_profile_id', ...required]);
    setSaving(false);
    if (result.error || !result.data) { showToast(t('error_save'), 'error'); return; }
    showToast(t(editing ? 'mc_av_updated' : 'mc_av_saved'));
    onSaved(result.data as ActSession, editing && f.session_date !== date ? [f.session_date, date] : [date]);
  };

  if (step === 1) {
    return (
      <BottomSheet open onClose={onClose} title={t('mc_av_step1_title')}>
        <div className="ac-kinds">
          {kinds.map((k) => <button key={k.value} type="button" onClick={() => pick(k.value)}><i aria-hidden className={k.icon} />{t(k.labelKey)}</button>)}
        </div>
        {!all && <button type="button" className="ap-more mt-3" style={{ margin: '12px auto 0', display: 'flex' }} onClick={() => setAll(true)}>{t('ap_ag_see_all')}</button>}
      </BottomSheet>
    );
  }

  return (
    <BottomSheet open onClose={onClose} onBack={() => setStep(1)} title={t(activityKindCfg(kind).labelKey)}
      footer={<button type="button" className="rk-cta w-full" disabled={saving} onClick={save}>{saving ? t('mc_saving') : t('mc_save')}</button>}>
      <div className="space-y-5">
        <DayChips value={date} onChange={setDate} />
        <div className="space-y-2">
          <Stepper label={t('ap_minutes')} unit="min" value={min} step={5} max={600} onChange={setMin} />
          {!whole && fields.includes('distance_km') && <Stepper label={t('ap_ac_distance')} unit="km" value={km} step={0.5} max={500} onChange={setKm} />}
          {!whole && fields.includes('meters') && <Stepper label={t('mc_av_field_meters')} unit="m" value={meters} step={50} max={20000} onChange={setMeters} />}
          {!whole && fields.includes('rounds') && <Stepper label={t('mc_av_field_rounds')} value={rounds} max={30} onChange={setRounds} />}
        </div>
        {/* En un Hyrox o un WOD el detalle ES la sesión; en el resto es un extra. */}
        {whole && <SportDetailFields kind={kind} value={detail} onChange={setDetail} />}

        <details className="ap-fold" open={!!(start.edit && (f?.note || f?.avg_hr || f?.incline_percent != null || f?.round_duration_sec || f?.detail))}>
          <summary>{t('ap_more_data')}</summary>
          <div className="space-y-5 pt-2">
            <textarea className="ap-input" rows={2} value={note} maxLength={500} aria-label={t('mc_av_note')} placeholder={t('mc_av_note_ph')} onChange={(e) => setNote(e.target.value)} />
            {ownFields && !whole && <SportDetailFields kind={kind} value={detail} onChange={setDetail} />}
            {fields.includes('pace') && (
              <Field label={t('mc_av_field_pace')}><input className="ap-input" inputMode="text" value={pace} placeholder={autoPace ? paceLabel(autoPace) : f?.pace_sec_per_km ? paceLabel(f.pace_sec_per_km) : '5:30'} onChange={(e) => setPace(e.target.value.replace(/[^\d:]/g, '').slice(0, 5))} /></Field>
            )}
            {fields.includes('incline') && (
              <div>
                <p className="ap-legend">{t('ap_ac_incline')}</p>
                <div className="ap-chips">
                  {INCLINE.map(([id, v, lo, hi]) => { const on = incline !== null && incline >= lo && incline <= hi; return <button key={id} type="button" aria-pressed={on} onClick={() => setIncline(on ? null : v)}>{t(`mc_av_incl_${id}`)}</button>; })}
                </div>
              </div>
            )}
            {fields.includes('round_duration') && <Stepper label={t('ap_ac_round')} unit="s" value={roundSec} step={30} max={600} onChange={setRoundSec} />}
            <Stepper label={t('mc_av_field_hr')} unit="ppm" value={hr} step={5} max={230} onChange={setHr} />
          </div>
        </details>
      </div>
    </BottomSheet>
  );
}
