import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase, type Opportunity, type Organization, type OrgEvent, type Profile } from '@/lib/supabase';
import { isAdminEmail } from '@/lib/admin';
import { isPastEvent } from '@/lib/opportunityDate';
import { useAuth } from '@/hooks/useAuth';
import { useSEO } from '@/hooks/useSEO';
import PublicPage, { BackLink, OrgTop } from '@/components/app/PublicPage';
import Reviews from '@/components/app/Reviews';
import { ShellLoading } from '@/components/app/AppShell';
import { BlockHead, Empty, Item } from '@/components/app/ui';
import { OFFER_ICON } from '@/components/offers/offers';

interface Sheet { profile: Profile; org: Organization | null; events: OrgEvent[]; offers: Opportunity[]; rating: { avg: number; n: number } | null }
const ICON: Record<string, string> = { promoter: 'ri-trophy-line', gym: 'ri-building-line', manager: 'ri-user-star-line' };

/** La ficha de una promotora, un gimnasio o un manager. */
export default function PromotoraPublicPage() {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  const name = sheet?.org?.org_name || sheet?.profile.full_name || '';
  useSEO({ title: `${name || t('ap_or_title')} | RANKD`, description: sheet?.org?.description || t('ap_or_seo') });

  const load = useCallback(async () => {
    setState('loading');
    const { data: profile, error } = await supabase.from('profiles').select('*').eq('id', id!).maybeSingle();
    if (error && error.code !== '22P02') { setState('error'); return; }
    if (!profile || ['brand', 'fighter', 'coach'].includes(profile.user_type)) { setState('missing'); return; }
    const [o, e, f, r] = await Promise.all([
      supabase.from('organizations').select('*').eq('profile_id', id!).maybeSingle(),
      supabase.from('organization_events').select('*').eq('org_profile_id', id!).order('event_date', { ascending: true }),
      supabase.from('opportunities').select('*').eq('profile_id', id!).eq('status', 'open').order('created_at', { ascending: false }),
      supabase.from('org_rating_summary').select('avg_rating, review_count').eq('org_profile_id', id!).maybeSingle(),
    ]);
    setSheet({
      profile, org: o.data, events: (e.data || []).filter((x) => x.status !== 'draft'), offers: (f.data || []).filter((x) => !isPastEvent(x.event_date)),
      rating: r.data && { avg: Number(r.data.avg_rating) || 0, n: r.data.review_count || 0 },
    });
    setState('ready');
  }, [id]);
  useEffect(() => { void load(); }, [load]);

  const hidden = state === 'ready' && !sheet?.org?.is_public && user?.id !== id && !isAdminEmail(user?.email);
  if (state !== 'ready' || !sheet || hidden) {
    return (
      <PublicPage>
        {state === 'loading' ? <ShellLoading />
          : state === 'error' ? <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} />
            : <Empty icon="ri-building-line" title={t('pp_not_found')} text={t('pp_not_found_desc')} action={t('ap_or_title')} onAction={() => navigate('/promotoras')} />}
      </PublicPage>
    );
  }

  const { profile, org } = sheet;
  const day = (d: string | null) => d && new Date(`${d}T12:00:00`).toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  const row = (e: OrgEvent) => (
    <Item key={e.id} lead={e.image_url ? <img className="ap-thumb" src={e.image_url} alt="" loading="lazy" /> : undefined} icon="ri-calendar-event-line" label={e.title} hint={[day(e.event_date), e.location].filter(Boolean).join(' · ')} onClick={() => navigate(`/evento/${e.id}`)} />
  );
  const next = sheet.events.filter((e) => !isPastEvent(e.event_date));
  const past = sheet.events.filter((e) => isPastEvent(e.event_date)).reverse();

  return (
    <PublicPage>
      <BackLink to="/promotoras" />
      <OrgTop name={name || '—'} logo={profile.avatar_url} icon={ICON[profile.user_type] || 'ri-building-line'} verified={profile.verified || org?.verified} line={[t(`ap_or_${profile.user_type}`), profile.location].filter(Boolean).join(' · ')} rating={sheet.rating} />
      {org?.description && <p className="ap-read" style={{ whiteSpace: 'pre-wrap' }}>{org.description}</p>}

      {sheet.offers.length > 0 && (
        <>
          <BlockHead title={t('pp_looking_now')} />
          <div className="ap-list">
            {sheet.offers.map((o) => <Item key={o.id} icon={OFFER_ICON[o.type] || 'ri-megaphone-line'} label={o.title} hint={[o.discipline, o.weight_class, o.location, day(o.event_date)].filter(Boolean).join(' · ')} onClick={() => navigate(`/opportunities?oferta=${o.id}`)} />)}
          </div>
        </>
      )}
      {next.length > 0 && <><BlockHead title={t('pp_upcoming_events')} /><div className="ap-list">{next.map(row)}</div></>}
      {past.length > 0 && <><BlockHead title={t('pp_past_events')} /><div className="ap-list">{past.slice(0, 10).map(row)}</div></>}
      {sheet.offers.length + sheet.events.length === 0 && <p className="ap-sub mt-5">{t('ap_or_quiet')}</p>}
      <Reviews orgId={profile.id} />
    </PublicPage>
  );
}
