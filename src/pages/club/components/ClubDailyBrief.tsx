import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type ClubSession } from '@/lib/supabase';
import { localISO } from '@/pages/mi-esquina/lib/trainingSummary';

export default function ClubDailyBrief({ orgId, onOpenDay }: { orgId: string; onOpenDay: (date: string) => void }) {
  const { t, i18n } = useTranslation();
  const [scope, setScope] = useState<'today' | 'upcoming'>('today');
  const [sessions, setSessions] = useState<ClubSession[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [retry, setRetry] = useState(0);
  const today = localISO(new Date());
  useEffect(() => {
    let alive = true; setStatus('loading'); setSessions([]);
    const load = async () => {
      try {
        const end = new Date(); end.setDate(end.getDate() + 6);
        const { data, error } = await supabase.from('club_sessions').select('*').eq('org_profile_id', orgId)
          .gte('session_date', today).lte('session_date', localISO(end)).order('session_date', { ascending: true });
        if (error) throw error;
        const order: Record<string, number> = { morning: 0, afternoon: 1, evening: 2 };
        const rows = ((data || []) as ClubSession[]).sort((a, b) => a.session_date.localeCompare(b.session_date) || (order[a.part_of_day] ?? 3) - (order[b.part_of_day] ?? 3));
        if (alive) { setSessions(rows); setStatus('ready'); }
      } catch { if (alive) setStatus('error'); }
    };
    void load(); return () => { alive = false; };
  }, [orgId, today, retry]);
  const rows = sessions.filter(s => scope !== 'today' || s.session_date === today);
  const locale = i18n.language.startsWith('en') ? 'en-GB' : 'es-ES';
  return <section className="rk-card rk-club-brief">
    <div className="rk-daily-heading"><h2>{t('daily_coach_title')}</h2>
      <div className="rk-brief-tabs" role="group" aria-label={t('daily_coach_period')}>
        <button onClick={() => setScope('today')} aria-pressed={scope === 'today'}>{t('daily_today')}</button>
        <button onClick={() => setScope('upcoming')} aria-pressed={scope === 'upcoming'}>{t('daily_upcoming')}</button>
      </div>
    </div>
    <div aria-live="polite" aria-busy={status === 'loading'}>
      {status === 'loading' ? <p className="rk-daily-muted">{t('ui_loading')}</p>
        : status === 'error' ? <><p className="rk-daily-muted">{t('daily_load_error')}</p><button className="rk-btn rk-btn-ghost" onClick={() => setRetry(n => n + 1)}>{t('daily_retry')}</button></>
        : rows.length ? <ul className="rk-coach-sessions">{rows.map(s => <li key={s.id}><button onClick={() => onOpenDay(s.session_date)}>
          <span className="rk-session-date"><strong>{new Date(s.session_date + 'T12:00:00').getDate()}</strong><span>{new Date(s.session_date + 'T12:00:00').toLocaleDateString(locale, { month: 'short' })}</span></span>
          <span className="min-w-0 flex-1"><strong className="block">{s.title}</strong><span className="rk-daily-muted">{t('cl_plan_part_' + s.part_of_day)}{s.group_label ? ' · ' + s.group_label : ''}</span></span>
          <i className="ri-arrow-right-line" aria-hidden />
        </button></li>)}</ul> : <div className="rk-coach-empty"><i className="ri-calendar-check-line" aria-hidden /><p>{t(scope === 'today' ? 'daily_coach_empty_today' : 'daily_coach_empty_week')}</p></div>}
    </div>
    <button onClick={() => onOpenDay(today)} className="rk-day-open">{t('daily_coach_plan')}<i className="ri-arrow-right-line" aria-hidden /></button>
  </section>;
}
