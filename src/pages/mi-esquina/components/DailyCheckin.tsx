import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import { isMissingTable } from '@/lib/dbState';
import { addDays, isoOf } from '@/lib/week';
import { fmtDecimal } from '@/lib/formatNumber';
import { Field, Stepper } from '@/components/app/ui';
import VoiceButton from '@/components/feature/VoiceButton';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export interface Checkin {
  entry_date: string;
  energy: number;
  soreness: number;
  sleep_hours: number | null;
  note: string | null;
}

const SCALE = [1, 2, 3, 4, 5];

/** Cómo estás hoy: energía, cansancio y sueño. Si ya lo hiciste, se abre relleno para cambiarlo. */
export default function DailyCheckin({ profile, showToast }: Props) {
  const { t } = useTranslation();
  const [state, setState] = useState<'loading' | 'ready' | 'off'>('loading');
  const [week, setWeek] = useState<Checkin[]>([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ energy: 3, soreness: 3, sleep: 7.5, note: '' });

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('daily_checkins').select('entry_date, energy, soreness, sleep_hours, note')
      .eq('fighter_profile_id', profile.id).gte('entry_date', isoOf(addDays(new Date(), -7))).order('entry_date', { ascending: false });
    if (isMissingTable(error)) { setState('off'); return; }
    const rows = (data || []) as Checkin[];
    setWeek(rows);
    const now = rows.find((r) => r.entry_date === isoOf(new Date()));
    if (now) setForm({ energy: now.energy, soreness: now.soreness, sleep: Number(now.sleep_hours) || 0, note: now.note || '' });
    setState('ready');
  }, [profile.id]);
  useEffect(() => { void load(); }, [load]);

  const put = (v: Partial<typeof form>) => setForm((f) => ({ ...f, ...v }));

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from('daily_checkins').upsert({
      fighter_profile_id: profile.id, entry_date: isoOf(new Date()), energy: form.energy, soreness: form.soreness,
      sleep_hours: form.sleep || null, note: form.note.trim() || null, updated_at: new Date().toISOString(),
    }, { onConflict: 'fighter_profile_id,entry_date' });
    setSaving(false);
    showToast(t(error ? 'error_save' : 'mc_ci_saved'), error ? 'error' : 'success');
  };

  if (state === 'loading') return <p className="ap-sub py-10 text-center" role="status">{t('mc_state_loading')}</p>;
  if (state === 'off') return <p className="ap-sub py-10 text-center">{t('ap_soon')}</p>;

  const avg = (v: number[]) => fmtDecimal(v.reduce((a, x) => a + x, 0) / v.length, 1);
  const slept = week.map((r) => Number(r.sleep_hours)).filter((x) => x > 0);

  const scale = (key: 'energy' | 'soreness', title: string, word: string) => (
    <div>
      <p className="ap-legend" style={{ display: 'flex', justifyContent: 'space-between' }}><span>{t(title)}</span><span style={{ color: 'var(--text)' }}>{t(`${word}${form[key]}`)}</span></p>
      <div className="ap-chips ap-chips--fit ap-chips--in">
        {SCALE.map((v) => <button key={v} type="button" aria-label={t(`${word}${v}`)} aria-pressed={form[key] === v} onClick={() => put({ [key]: v })}>{v}</button>)}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {scale('energy', 'mc_ci_energy', 'mc_ci_energy_')}
      {scale('soreness', 'mc_ci_soreness', 'mc_ci_sore_')}
      <Stepper label={t('mc_ci_sleep')} unit="h" value={form.sleep} step={0.5} min={0} max={14} onChange={(v) => put({ sleep: v })} />
      <Field label={t('mc_ci_note')}>
        <span className="flex gap-2">
          <input className="ap-input flex-1 min-w-0" value={form.note} maxLength={140} placeholder={t('mc_ci_note_ph')} onChange={(e) => put({ note: e.target.value })} />
          <VoiceButton compact onResult={(x) => put({ note: `${form.note} ${x}`.trim().slice(0, 140) })} />
        </span>
      </Field>
      <button type="button" className="rk-cta w-full" disabled={saving} onClick={save}>{t('mc_save')}</button>
      {week.length > 1 && (
        <p className="ap-sub">{t('ap_ci_week', { energy: avg(week.map((r) => r.energy)) })}{slept.length > 1 && ` · ${t('ap_ci_week_sleep', { h: avg(slept) })}`}</p>
      )}
    </div>
  );
}
