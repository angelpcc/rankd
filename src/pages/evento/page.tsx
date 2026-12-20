import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase, type EventBout, type OrgEvent } from '@/lib/supabase';
import { isAdminEmail } from '@/lib/admin';
import { isPastEvent } from '@/lib/opportunityDate';
import { useAuth } from '@/hooks/useAuth';
import { useSEO } from '@/hooks/useSEO';
import PublicPage, { BackLink } from '@/components/app/PublicPage';
import { ShellLoading } from '@/components/app/AppShell';
import { BlockHead, Empty, Face, Item } from '@/components/app/ui';

/** Una velada: el cartel, cuándo y dónde, la entrada y quién pelea. */
export default function EventoPage() {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [event, setEvent] = useState<OrgEvent | null>(null);
  const [org, setOrg] = useState<{ id: string; full_name: string | null; avatar_url: string | null } | null>(null);
  const [bouts, setBouts] = useState<EventBout[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  useSEO({ title: `${event?.title || t('ap_nav_events')} | RANKD`, description: event?.description || t('ap_evp_seo') });

  const load = useCallback(async () => {
    setState('loading');
    const { data, error } = await supabase.from('organization_events').select('*').eq('id', id!).maybeSingle();
    if (error && error.code !== '22P02') { setState('error'); return; }
    if (!data) { setState('missing'); return; }
    const [o, b] = await Promise.all([
      supabase.from('profiles').select('id, full_name, avatar_url').eq('id', data.org_profile_id).maybeSingle(),
      supabase.from('event_bouts').select('*').eq('event_id', data.id).order('bout_order', { ascending: true }),
    ]);
    setEvent(data);
    setOrg(o.data);
    setBouts((b.data || []) as EventBout[]);
    setState('ready');
  }, [id]);
  useEffect(() => { void load(); }, [load]);

  // Un borrador solo lo ve quien lo está preparando, aunque otro tenga el enlace.
  const hidden = event?.status === 'draft' && event.org_profile_id !== user?.id && !isAdminEmail(user?.email);
  if (state !== 'ready' || !event || hidden) {
    return (
      <PublicPage>
        {state === 'loading' ? <ShellLoading />
          : state === 'error' ? <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} />
            : <Empty icon="ri-calendar-close-line" title={t('ev_nf_title')} text={t('ev_nf_desc')} action={t('ev_nf_cta')} onAction={() => navigate('/eventos')} />}
      </PublicPage>
    );
  }

  const past = isPastEvent(event.event_date);
  const tickets = event.external_link?.trim();
  const date = event.event_date && new Date(`${event.event_date}T12:00:00`).toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  // El estelar, arriba del todo.
  const card = [...bouts].sort((a, b) => Number(!!b.is_main) - Number(!!a.is_main) || a.bout_order - b.bout_order);
  const corner = (b: EventBout, side: 'a' | 'b') => {
    const pid = side === 'a' ? b.fighter_a_profile_id : b.fighter_b_profile_id;
    const name = (side === 'a' ? b.fighter_a_name : b.fighter_b_name) || t('evb_public_tbd');
    const out = b.result === side ? 'win' : b.result && b.result !== 'draw' ? 'loss' : undefined;
    const inner = <>{name}{out === 'win' && <i aria-label={t('ap_fi_win')} className="ri-check-line" />}</>;
    return pid ? <Link to={`/fighter/${pid}`} data-out={out}>{inner}</Link> : <span data-out={out}>{inner}</span>;
  };

  return (
    <PublicPage>
      <BackLink to="/eventos" />
      {event.image_url && <img className="ev-poster" src={event.image_url} alt="" />}
      <h1 className="ev-title">{event.title}</h1>
      {(date || event.location) && (
        <ul className="ev-when">
          {date && <li><i aria-hidden className="ri-calendar-event-line" /><span>{date}</span></li>}
          {event.location && <li><i aria-hidden className="ri-map-pin-line" /><span>{event.location}</span></li>}
        </ul>
      )}
      {past ? <p className="ap-note">{t('ap_evp_done')}</p>
        : tickets ? <a className="rk-cta w-full" href={tickets} target="_blank" rel="noopener noreferrer nofollow">{t('ap_evp_buy')}</a>
          : <p className="ap-note">{t('ev_tickets_soon')}</p>}

      {card.length > 0 && (
        <>
          <BlockHead title={t('evb_card')} />
          <div className="ap-list">
            {card.map((b) => (
              <div key={b.id} className="ev-bout" data-main={b.is_main || undefined}>
                {corner(b, 'a')}<small>vs</small>{corner(b, 'b')}
                <p>{[b.is_main && t('evb_main_event'), b.weight_class, b.rounds && t('evb_public_rounds', { n: b.rounds }), b.status === 'tentative' && t('evb_bout_tentative'), b.result === 'draw' && t('evb_result_draw')].filter(Boolean).join(' · ')}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {event.description && <><BlockHead title={t('ev_about')} /><p className="ap-read" style={{ whiteSpace: 'pre-wrap' }}>{event.description}</p></>}
      {org && <><BlockHead title={t('ev_organizes')} /><div className="ap-list"><Item lead={<Face name={org.full_name} src={org.avatar_url} />} label={org.full_name || t('ev_promoter')} onClick={() => navigate(`/promotora/${org.id}`)} /></div></>}
    </PublicPage>
  );
}
