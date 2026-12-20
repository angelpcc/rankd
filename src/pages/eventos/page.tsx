import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase, type OrgEvent } from '@/lib/supabase';
import { isPastEvent } from '@/lib/opportunityDate';
import { useAuth } from '@/hooks/useAuth';
import { useSEO } from '@/hooks/useSEO';
import PublicPage from '@/components/app/PublicPage';
import { ShellLoading } from '@/components/app/AppShell';
import { BlockHead, Empty, Item, ScreenHead } from '@/components/app/ui';

const PAGE = 20;

/** Las veladas que vienen, la más cercana con su cartel, y las que ya pasaron. */
export default function EventosPage() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [events, setEvents] = useState<OrgEvent[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState('');
  const [max, setMax] = useState(PAGE);
  useSEO({ title: `${t('ap_nav_events')} | RANKD`, description: t('ap_evp_seo') });

  const load = useCallback(async () => {
    setFailed(false);
    const { data, error } = await supabase.from('organization_events').select('*').order('event_date', { ascending: true });
    if (error) { setFailed(true); return; }
    setEvents((data || []).filter((e) => e.status !== 'draft'));
  }, []);
  useEffect(() => { void load(); }, [load]);

  const day = (e: OrgEvent) => e.event_date && new Date(`${e.event_date}T12:00:00`).toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
  const line = (e: OrgEvent) => [day(e), e.location].filter(Boolean).join(' · ');
  const term = q.trim().toLowerCase();
  const found = (events || []).filter((e) => !term || `${e.title} ${e.location || ''}`.toLowerCase().includes(term));
  const next = found.filter((e) => !isPastEvent(e.event_date));
  const past = found.filter((e) => isPastEvent(e.event_date)).reverse();
  // La primera con cartel se enseña en grande. Al buscar, todas iguales.
  const star = !term && next[0]?.image_url ? next[0] : null;
  const row = (e: OrgEvent) => (
    <Item key={e.id} lead={e.image_url ? <img className="ap-thumb" src={e.image_url} alt="" loading="lazy" /> : undefined} icon="ri-calendar-event-line" label={e.title} hint={line(e)} onClick={() => navigate(`/evento/${e.id}`)} />
  );

  return (
    <PublicPage>
      <ScreenHead title={t('ap_nav_events')} sub={t('ap_evp_sub')} />
      {profile?.user_type === 'promoter' && <button type="button" className="rk-cta w-full mb-4" onClick={() => navigate('/dashboard/org?tab=events&nuevo=1')}>{t('ap_new_event')}</button>}
      {failed ? <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} /> : !events ? <ShellLoading /> : (
        <>
          {events.length > 8 && <input type="search" className="ap-input mb-4" value={q} placeholder={t('ap_evp_search')} aria-label={t('ap_evp_search')} onChange={(e) => { setQ(e.target.value); setMax(PAGE); }} />}
          {next.length === 0 && <Empty icon="ri-calendar-event-line" title={t(term ? 'ap_evp_none' : 'ap_evp_empty')} text={term ? undefined : t('ap_evp_empty_text')} />}
          {star && (
            <button type="button" className="ev-next" onClick={() => navigate(`/evento/${star.id}`)}>
              <img src={star.image_url!} alt="" />
              <span><b>{star.title}</b><small>{line(star)}</small></span>
            </button>
          )}
          {next.length > (star ? 1 : 0) && <div className="ap-list">{next.filter((e) => e !== star).slice(0, max).map(row)}</div>}
          {past.length > 0 && <><BlockHead title={t('evb_filter_past')} /><div className="ap-list">{past.slice(0, max).map(row)}</div></>}
          {Math.max(next.length, past.length) > max && <button type="button" className="rk-nav-btn w-full mt-3" onClick={() => setMax(max + PAGE)}>{t('ap_see_more')}</button>}
        </>
      )}
    </PublicPage>
  );
}
