import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type ClubSession, type GymRosterEntry } from '@/lib/supabase';
import { isMissingTable } from '@/lib/dbState';
import BottomSheet from '@/components/base/BottomSheet';
import { ShellLoading } from '@/components/app/AppShell';
import { Empty, Field } from '@/components/app/ui';
import { CLUB_TYPES, PARTS, PART_ORDER, addDays, isoOf, mondayOf, partOf, typeOf } from '../lib';

interface Props {
  orgId: string;
  coachId: string;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

/** Plan de la semana: los siete días en una lista y un botón para añadir. */
export default function ClubPlan({ orgId, coachId, showToast }: Props) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const todayISO = isoOf(new Date());

  const [weekStart, setWeekStart] = useState(() => mondayOf(new Date()));
  const [sessions, setSessions] = useState<ClubSession[]>([]);
  const [roster, setRoster] = useState<GymRosterEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [formDay, setFormDay] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [sesRes, rosterRes] = await Promise.all([
      supabase.from('club_sessions').select('*').eq('org_profile_id', orgId)
        .gte('session_date', isoOf(weekStart)).lte('session_date', isoOf(addDays(weekStart, 6))).order('session_date', { ascending: true }),
      supabase.from('gym_roster').select('*').eq('org_profile_id', orgId).eq('status', 'active').not('fighter_profile_id', 'is', null),
    ]);
    if (isMissingTable(sesRes.error)) { setUnavailable(true); setLoading(false); return; }
    setSessions((sesRes.data || []) as ClubSession[]);
    setRoster((rosterRes.data || []) as GymRosterEntry[]);
    setLoading(false);
  }, [orgId, weekStart]);

  useEffect(() => { void load(); }, [load]);

  const byDate = useMemo(() => {
    const m = new Map<string, ClubSession[]>();
    sessions.forEach((s) => { const l = m.get(s.session_date) || []; l.push(s); m.set(s.session_date, l); });
    m.forEach((l) => l.sort((a, b) => (PART_ORDER[a.part_of_day] ?? 9) - (PART_ORDER[b.part_of_day] ?? 9)));
    return m;
  }, [sessions]);

  const removeSession = async (s: ClubSession) => {
    if (!window.confirm(t('ap_delete_ask', { what: s.title }))) return;
    setSessions((xs) => xs.filter((x) => x.id !== s.id));
    const { error } = await supabase.from('club_sessions').delete().eq('id', s.id);
    if (error) { showToast(t('error_save'), 'error'); void load(); } else showToast(t('cl_plan_deleted'));
  };

  const addSession = async (p: NewSession) => {
    const { data, error } = await supabase.from('club_sessions').insert({
      org_profile_id: orgId, coach_profile_id: coachId,
      session_date: p.session_date, part_of_day: p.part_of_day, session_type: p.session_type,
      title: p.title, group_label: p.group_label, notes: p.notes,
    }).select().maybeSingle();
    if (error || !data) { showToast(t('error_save'), 'error'); return; }
    setSessions((s) => [...s, data as ClubSession]);
    setFormDay(null);
    // Asignación opcional: se sugiere en el plan de cada boxeador (source='coach').
    if (p.assignTo.length > 0) {
      const { data: res } = await supabase.rpc('rk_coach_assign_plan', {
        p_org: orgId, p_fighter_ids: p.assignTo, p_event_date: p.session_date,
        p_session_type: p.session_type, p_title: p.title, p_time: null, p_notes: p.notes,
      });
      const n = (res as { count?: number } | null)?.count ?? 0;
      if (n > 0) { showToast(t('cl_assign_sent', { n })); return; }
    }
    showToast(t('cl_plan_saved'));
  };

  if (loading) return <ShellLoading />;
  if (unavailable) return <Empty icon="ri-calendar-line" title={t('cl_plan_unavailable_title')} text={t('cl_plan_unavailable_desc')} />;

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const short = (d: Date) => d.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  const thisWeek = isoOf(weekStart) === isoOf(mondayOf(new Date()));

  return (
    <>
      <div className="flex items-center justify-between mb-3">
        <button type="button" className="ap-icon" onClick={() => setWeekStart(addDays(weekStart, -7))} aria-label={t('ap_prev_week')}><i aria-hidden className="ri-arrow-left-s-line" /></button>
        <button type="button" className="ap-more" style={{ margin: 0 }} onClick={() => setWeekStart(mondayOf(new Date()))} disabled={thisWeek}>
          {thisWeek ? t('ap_this_week') : `${short(weekStart)} – ${short(addDays(weekStart, 6))}`}
        </button>
        <button type="button" className="ap-icon" onClick={() => setWeekStart(addDays(weekStart, 7))} aria-label={t('ap_next_week')}><i aria-hidden className="ri-arrow-right-s-line" /></button>
      </div>

      <div className="ap-list">
        {days.map((d) => {
          const dISO = isoOf(d);
          const items = byDate.get(dISO) || [];
          const today = dISO === todayISO;
          return (
            <div key={dISO} className="ap-day" data-today={today || undefined}>
              <div className="ap-day-date">
                <span>{d.toLocaleDateString(locale, { weekday: 'short' }).replace('.', '')}</span>
                <strong>{d.getDate()}</strong>
              </div>
              <div className="flex-1 min-w-0">
                {items.length === 0 && (
                  <button type="button" className="ap-day-free" onClick={() => setFormDay(dISO)}>{t('cl_plan_free_day')}</button>
                )}
                {items.map((s) => (
                  <div key={s.id} className="ap-day-item">
                    <i aria-hidden className={typeOf(s.session_type).icon} />
                    <div className="min-w-0 flex-1">
                      <p>{s.title}</p>
                      <small>{[t(partOf(s.part_of_day).key), s.group_label, s.notes].filter(Boolean).join(' · ')}</small>
                    </div>
                    <button type="button" className="ap-icon" aria-label={t('ap_delete')} onClick={() => removeSession(s)}><i aria-hidden className="ri-delete-bin-line" /></button>
                  </div>
                ))}
              </div>
              <button type="button" className="ap-icon" aria-label={`${t('cl_plan_add')} · ${d.toLocaleDateString(locale, { weekday: 'long' })}`} onClick={() => setFormDay(dISO)}>
                <i aria-hidden className="ri-add-line" />
              </button>
            </div>
          );
        })}
      </div>

      <button type="button" className="rk-cta w-full mt-4" onClick={() => setFormDay(thisWeek ? todayISO : isoOf(weekStart))}>{t('cl_plan_add')}</button>

      {formDay && <PlanSheet day={formDay} days={days} locale={locale} roster={roster} onSubmit={addSession} onClose={() => setFormDay(null)} />}
    </>
  );
}

interface NewSession {
  session_date: string; part_of_day: string; session_type: string; title: string;
  group_label: string | null; notes: string | null; assignTo: string[];
}

function PlanSheet({ day, days, locale, roster, onSubmit, onClose }: {
  day: string; days: Date[]; locale: string; roster: GymRosterEntry[]; onSubmit: (p: NewSession) => Promise<void>; onClose: () => void;
}) {
  const { t } = useTranslation();
  const [date, setDate] = useState(day);
  const [part, setPart] = useState('evening');
  const [type, setType] = useState('tecnica');
  const [title, setTitle] = useState('');
  const [group, setGroup] = useState('');
  const [notes, setNotes] = useState('');
  const [assignTo, setAssignTo] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    setSaving(true);
    await onSubmit({
      session_date: date, part_of_day: part, session_type: type, title: title.trim() || t(typeOf(type).key),
      group_label: group.trim() || null, notes: notes.trim() || null, assignTo,
    });
    setSaving(false);
  };

  return (
    <BottomSheet open onClose={onClose} title={t('cl_plan_new')}
      footer={<button type="button" className="rk-cta w-full" disabled={saving} onClick={submit}>{saving ? t('dash_saving') : t('mc_save')}</button>}>
      <div className="space-y-6">
        <div className="ap-week">
          {days.map((d) => (
            <button key={isoOf(d)} type="button" aria-pressed={isoOf(d) === date} onClick={() => setDate(isoOf(d))}>
              <span>{d.toLocaleDateString(locale, { weekday: 'narrow' })}</span><strong>{d.getDate()}</strong>
            </button>
          ))}
        </div>
        <div>
          <p className="ap-legend">{t('ap_what')}</p>
          <div className="ap-chips">
            {CLUB_TYPES.map((s) => <button key={s.value} type="button" aria-pressed={type === s.value} onClick={() => setType(s.value)}><i aria-hidden className={s.icon} />{t(s.key)}</button>)}
          </div>
        </div>
        <div>
          <p className="ap-legend">{t('ap_when')}</p>
          <div className="ap-chips">
            {PARTS.map((p) => <button key={p.value} type="button" aria-pressed={part === p.value} onClick={() => setPart(p.value)}>{t(p.key)}</button>)}
          </div>
        </div>
        <details className="ap-fold">
          <summary>{t('ap_more_options')}</summary>
          <div className="space-y-5 pt-3">
            <Field label={t('cl_plan_title_field')}><input className="ap-input" maxLength={80} value={title} placeholder={t(typeOf(type).key)} onChange={(e) => setTitle(e.target.value)} /></Field>
            <Field label={t('cl_plan_group')}><input className="ap-input" maxLength={60} value={group} placeholder={t('cl_plan_group_ph')} onChange={(e) => setGroup(e.target.value)} /></Field>
            <Field label={t('cl_plan_notes')}><textarea className="ap-input" rows={2} maxLength={280} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
            {roster.length > 0 && (
              <div>
                <p className="ap-legend">{t('ap_send_to')}</p>
                <div className="ap-chips">
                  {roster.map((r) => {
                    const id = r.fighter_profile_id as string;
                    return <button key={r.id} type="button" aria-pressed={assignTo.includes(id)} onClick={() => setAssignTo((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]))}>{r.display_name}</button>;
                  })}
                </div>
                <p className="ap-sub">{t('cl_plan_assign_hint')}</p>
              </div>
            )}
          </div>
        </details>
      </div>
    </BottomSheet>
  );
}
