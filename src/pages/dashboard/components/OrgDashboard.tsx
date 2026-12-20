import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile, type Opportunity } from '@/lib/supabase';
import { useOrgCompletion } from '@/hooks/useProfileCompletion';
import AppShell, { ShellLoading } from '@/components/app/AppShell';
import MeScreen, { MeHeader } from '@/components/app/MeScreen';
import { BlockHead, Empty, Item, ScreenHead, SwitchRow, Tabs } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';
import FighterFinder from '@/components/app/FighterFinder';
import Applicants from '@/components/offers/Applicants';
import MyOffers from '@/components/offers/MyOffers';
import OrgProfileForm, { type OrgRow } from './OrgProfileForm';
import GymGallery from './GymGallery';
import PromoterEvents from './PromoterEvents';
import GymCoaches from './GymCoaches';
import MessagesPanel from './messages/MessagesPanel';
import VerificationPanel from './VerificationPanel';

// Panel de promotora, gimnasio y mánager. Cada pantalla va en la dirección
// (?tab=). Inicio responde a una pregunta: qué tengo en marcha.

const TYPE_LABEL: Record<string, string> = {
  promoter: 'dash_org_type_promoter', manager: 'dash_org_type_manager', gym: 'dash_org_type_gym', organizer: 'dash_org_type_organizer',
};

interface EventRow { id: string; title: string; event_date: string | null; location: string | null; image_url: string | null }

export default function OrgDashboard({ profile: initial }: { profile: Profile }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const [params, setParams] = useSearchParams();
  const [profile, setProfile] = useState(initial);
  const [org, setOrg] = useState<OrgRow | null>(null);
  const [opps, setOpps] = useState<Opportunity[]>([]);
  const [applicants, setApplicants] = useState(0);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [tickets, setTickets] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const completion = useOrgCompletion(profile, org?.org_name, org?.description || undefined);

  const tab = params.get('tab') || 'overview';
  const open = (id: string) => setParams(id === 'overview' ? {} : { tab: id });
  const back = () => open('perfil');
  const chat = (con: string) => setParams({ tab: 'messages', con });
  const isGym = profile.user_type === 'gym';
  const isPromoter = profile.user_type === 'promoter';
  const isManager = profile.user_type === 'manager';

  useEffect(() => { window.scrollTo(0, 0); }, [tab]);

  const load = useCallback(async () => {
    const [{ data: orgData }, { data: oppData }, { data: evData }] = await Promise.all([
      supabase.from('organizations').select('*').eq('profile_id', initial.id).maybeSingle(),
      supabase.from('opportunities').select('*').eq('profile_id', initial.id).order('created_at', { ascending: false }),
      supabase.from('organization_events').select('id, title, event_date, location, image_url').eq('org_profile_id', initial.id).order('event_date', { ascending: true }),
    ]);
    if (orgData) setOrg(orgData);
    setOpps(oppData || []);
    setEvents(evData || []);

    const [apps, orders] = await Promise.all([
      oppData?.length
        ? supabase.from('applications').select('id', { count: 'exact', head: true }).in('opportunity_id', oppData.map((o) => o.id))
        : null,
      evData?.length
        ? supabase.from('ticket_orders').select('event_id, quantity').in('event_id', evData.map((e) => e.id))
        : null,
    ]);
    setApplicants(apps?.count || 0);
    const byEvent: Record<string, number> = {};
    (orders?.data || []).forEach((o) => { byEvent[o.event_id] = (byEvent[o.event_id] || 0) + (o.quantity || 0); });
    setTickets(byEvent);
    setLoading(false);
  }, [initial.id]);

  useEffect(() => { void load(); }, [load]);

  const isPublic = !!org?.is_public;
  const name = org?.org_name || profile.full_name || t(TYPE_LABEL[profile.user_type] || 'dash_org_type_organizer');

  const togglePublic = async (next: boolean) => {
    if (busy) return;
    if (next && (!org?.org_name?.trim() || !profile.location?.trim())) {
      showToast(t(!org?.org_name?.trim() ? 'dash_org_validation_name' : 'dash_org_validation_location'), 'error');
      open('profile');
      return;
    }
    if (!org) return;
    setBusy(true);
    const { error } = await supabase.from('organizations').update({ is_public: next, updated_at: new Date().toISOString() }).eq('id', org.id);
    setBusy(false);
    if (error) { showToast(t('dash_visibility_error'), 'error'); return; }
    setOrg({ ...org, is_public: next });
    showToast(t(next ? 'dash_org_published_ok' : 'dash_org_hidden_ok'));
  };

  const openOpps = opps.filter((o) => o.status === 'open');
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const upcoming = events.filter((e) => !e.event_date || new Date(`${e.event_date}T12:00:00`) >= today);
  const sold = Object.values(tickets).reduce((a, b) => a + b, 0);
  const when = (iso: string | null) => {
    if (!iso) return '';
    const d = new Date(`${iso}T12:00:00`);
    const days = Math.floor((d.getTime() - today.getTime()) / 86400000);
    const rel = days === 0 ? t('dash_org_ev_today') : days === 1 ? t('dash_org_ev_in_days_one') : t('dash_org_ev_in_days', { n: days });
    return `${d.toLocaleDateString(locale, { day: 'numeric', month: 'short' })} · ${rel}`;
  };

  const overview = () => (
    <>
      <ScreenHead title={name} sub={t(TYPE_LABEL[profile.user_type] || 'dash_org_type_organizer')} />

      {!isPublic && (
        <div className="ap-note mb-3">
          <i aria-hidden className="ri-eye-off-line" />
          <p className="flex-1">{t('ap_hidden_note')}</p>
          <button type="button" className="rk-nav-btn" disabled={busy} onClick={() => togglePublic(true)}>{t('ap_publish')}</button>
        </div>
      )}

      <div className="ap-figs">
        <button type="button" className="ap-fig" onClick={() => open('opportunities')}><strong>{openOpps.length}</strong><span>{t('ap_fig_offers', { count: openOpps.length })}</span></button>
        <button type="button" className="ap-fig" onClick={() => open('applicants')}><strong>{applicants}</strong><span>{t('ap_fig_candidates', { count: applicants })}</span></button>
        {isPromoter && <button type="button" className="ap-fig" onClick={() => open('events')}><strong>{sold}</strong><span>{t('ap_fig_tickets', { count: sold })}</span></button>}
      </div>

      {isPromoter && (
        <>
          <BlockHead title={t('dash_org_upcoming_events')} action={events.length ? t('dash_org_manage') : undefined} onAction={() => open('events')} />
          {upcoming.length === 0 ? (
            <Empty icon="ri-calendar-event-line"
              title={t(events.length ? 'dash_org_all_past_title' : 'dash_org_no_events_title')}
              text={t(events.length ? 'dash_org_all_past_desc' : 'ap_events_empty')} />
          ) : (
            <div className="ap-list">
              {upcoming.slice(0, 4).map((ev) => (
                <button key={ev.id} type="button" className="ap-item" onClick={() => open('events')}>
                  {ev.image_url
                    ? <img src={ev.image_url} alt="" className="w-12 h-12 rounded-lg object-cover flex-none" />
                    : <i aria-hidden className="ri-calendar-event-line" />}
                  <span className="ap-item-text"><span className="truncate">{ev.title}</span><small>{when(ev.event_date)}</small></span>
                  <span className="ap-item-value">{t('ap_n_tickets', { count: tickets[ev.id] || 0 })}</span>
                </button>
              ))}
            </div>
          )}
          <button type="button" className="rk-cta w-full mt-4" onClick={() => open('events')}>{t('ap_new_event')}</button>
        </>
      )}

      <BlockHead title={t('ap_offers')} action={opps.length ? t('dash_org_view_all') : undefined} onAction={() => open('opportunities')} />
      {opps.length === 0 ? (
        <Empty icon="ri-megaphone-line" title={t('dash_org_no_opps')} text={t('ap_offers_empty')} />
      ) : (
        <div className="ap-list">
          {opps.slice(0, 4).map((o) => (
            <Item key={o.id} icon="ri-megaphone-line" label={o.title} hint={o.location || undefined}
              value={t(o.status === 'open' ? 'dash_org_open' : 'dash_org_closed')} onClick={() => open('opportunities')} />
          ))}
        </div>
      )}
      {!isPromoter && <button type="button" className="rk-cta w-full mt-4" onClick={() => open('opportunities')}>{t('ap_new_offer')}</button>}
    </>
  );

  const me = () => (
    <MeScreen profile={profile}>
      <MeHeader name={name} avatar={profile.avatar_url}
        line={[t(TYPE_LABEL[profile.user_type] || 'dash_org_type_organizer'), profile.location].filter(Boolean).join(' · ')} onEdit={() => open('profile')} />
      <div className="ap-list">
        {!completion.isReady && <Item icon="ri-edit-line" label={t('ap_complete')} value={`${completion.percent} %`} onClick={() => open('profile')} />}
        {org && <SwitchRow label={t('ap_visible')} hint={t(isPublic ? 'ap_visible_on' : 'ap_visible_off')} on={isPublic} disabled={busy} onChange={togglePublic} />}
        {!isManager && <Item icon="ri-user-received-line" label={t('dash_org_tab_applicants')} value={applicants || undefined} onClick={() => open('applicants')} />}
        {isGym && <Item icon="ri-user-voice-line" label={t('cl_coaches_tab')} onClick={() => open('coaches')} />}
        {isGym && <Item icon="ri-image-2-line" label={t('dash_org_quick_gallery')} onClick={() => open('gallery')} />}
        <Item icon="ri-shield-check-line" label={t('dash_org_tab_verification')} value={t(`ap_verif_${profile.verification_status || 'unverified'}`)} onClick={() => open('verification')} />
      </div>
    </MeScreen>
  );

  // Ofertas y sus candidatos son la misma tarea: van juntas. El mánager tiene
  // los candidatos en la barra de abajo.
  const offerTabs = !isManager && (
    <Tabs items={[{ id: 'opportunities', label: t('ap_offers') }, { id: 'applicants', label: t('dash_org_tab_applicants') }]} value={tab} onChange={open} />
  );

  const screen = () => {
    switch (tab) {
      case 'perfil': return me();
      case 'profile': return (
        <>
          <ScreenHead title={t('ap_edit_profile')} onBack={back} />
          <OrgProfileForm profile={profile} org={org} onAvatar={(url) => setProfile((p) => ({ ...p, avatar_url: url }))}
            onSaved={(p, o) => { setProfile(p); setOrg(o); back(); }} />
        </>
      );
      case 'opportunities': return <><ScreenHead title={t('ap_offers')} />{offerTabs}<MyOffers profile={profile} start={{ type: isGym ? 'sparring' : 'combate', location: profile.location }} onApplicants={(oferta) => setParams({ tab: 'applicants', oferta })} onChanged={load} /></>;
      case 'applicants': return <><ScreenHead title={t(isManager ? 'dash_org_tab_applicants' : 'ap_offers')} />{offerTabs}<Applicants me={profile.id} onChat={chat} /></>;
      case 'fighters': return <><ScreenHead title={t('ap_nav_fighters')} /><FighterFinder /></>;
      case 'events': return isPromoter ? <><ScreenHead title={t('ap_nav_events')} /><PromoterEvents profile={profile} showToast={showToast} /></> : overview();
      case 'gallery': return isGym ? <><ScreenHead title={t('dash_org_tab_gallery')} onBack={back} /><GymGallery profile={profile} showToast={showToast} /></> : overview();
      case 'coaches': return isGym ? <><ScreenHead title={t('cl_coaches_tab')} onBack={back} /><GymCoaches profile={profile} showToast={showToast} /></> : overview();
      case 'messages': return <><ScreenHead title={t('dash_org_tab_messages')} /><MessagesPanel currentUserId={profile.id} /></>;
      case 'verification': return <><ScreenHead title={t('dash_org_tab_verification')} onBack={back} /><VerificationPanel profile={profile} showToast={showToast} onUpdate={load} /></>;
      default: return overview();
    }
  };

  const wide = ['events', 'gallery', 'messages'].includes(tab);
  return (
    <AppShell profile={profile} section={`org-${tab}`} wide={wide}>
      {loading ? <ShellLoading /> : screen()}
    </AppShell>
  );
}
