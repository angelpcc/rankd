import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import WeekStrip from './WeekStrip';
import { currentWeek, localISO } from '../lib/trainingSummary';
import { summarizeItem, KIND_META, type DayPlanItem } from '../lib/dayPlan';

interface Props {
  profileId: string;
  refreshKey: number;
  activeDates: Set<string>;
  minutes: number;
  byDate: Record<string, { sessions: number; minutes: number }>;
  onOpenDay: (date: string) => void;
}

export default function DailyWeek({ profileId, refreshKey, activeDates, minutes, byDate, onOpenDay }: Props) {
  const { t, i18n } = useTranslation();
  const [selected, setSelected] = useState(() => localISO(new Date()));
  const [items, setItems] = useState<DayPlanItem[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [retry, setRetry] = useState(0);
  const start = currentWeek()[0];
  useEffect(() => {
    let alive = true;
    setStatus('loading'); setItems([]);
    const load = async () => {
      try {
        const end = currentWeek()[6];
        const { data, error } = await supabase.from('day_plan_items').select('*').eq('fighter_profile_id', profileId)
          .gte('plan_date', start).lte('plan_date', end).order('created_at', { ascending: true });
        if (error) throw error;
        if (alive) { setItems((data || []) as DayPlanItem[]); setStatus('ready'); }
      } catch { if (alive) setStatus('error'); }
    };
    void load();
    return () => { alive = false; };
  }, [profileId, refreshKey, start, retry]);
  const planned = items.filter(item => item.source !== 'logged');
  const dayItems = planned.filter(item => item.plan_date === selected);
  const recorded = byDate[selected];
  const locale = i18n.language.startsWith('en') ? 'en-GB' : 'es-ES';
  return <section className="rk-card rk-daily-week" aria-label={t('daily_week')}>
    <div className="rk-daily-heading">
      <div><p className="rk-label">{t('daily_week')}</p><h2>{t('daily_active_days', { count: activeDates.size })}</h2></div>
      <span className="rk-daily-minutes"><i className="ri-time-line" aria-hidden /> {minutes} min</span>
    </div>
    <WeekStrip activeDates={activeDates} plannedDates={new Set(planned.map(item => item.plan_date))} selectedDate={selected} onDayClick={setSelected} />
    <div className="rk-day-detail" aria-live="polite" aria-busy={status === 'loading'}>
      <div className="rk-daily-heading"><h3>{new Date(selected + 'T12:00:00').toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'short' })}</h3>
        {recorded?.sessions > 0 && <span className="rk-day-done"><i className="ri-check-double-line" aria-hidden /> {t('daily_sessions', { count: recorded.sessions })}</span>}
      </div>
      {status === 'loading' ? <p className="rk-daily-muted" role="status">{t('ui_loading')}</p>
        : status === 'error' ? <div className="rk-daily-heading"><p className="rk-daily-muted">{t('daily_load_error')}</p><button className="rk-btn rk-btn-ghost" onClick={() => setRetry(n => n + 1)}>{t('daily_retry')}</button></div>
        : dayItems.length > 0 ? <ul className="rk-day-items">{dayItems.slice(0, 3).map(item => <li key={item.id}>
          <i className={item.completed ? 'ri-checkbox-circle-fill' : KIND_META[item.kind].icon} aria-hidden style={{ color: item.completed ? '#4ade80' : KIND_META[item.kind].hex }} />
          <span>{summarizeItem(item, t)}</span>
          {item.completed && <span className="sr-only">{t('daily_recorded')}</span>}
        </li>)}{dayItems.length > 3 && <li className="rk-daily-muted">{t('daily_more', { count: dayItems.length - 3 })}</li>}</ul>
        : <p className="rk-daily-muted">{recorded?.sessions ? t('daily_logged_hint') : t('daily_empty')}</p>}
      <button className="rk-day-open" onClick={() => onOpenDay(selected)}>{t('daily_open_day')}<i className="ri-arrow-right-line" aria-hidden /></button>
    </div>
  </section>;
}
