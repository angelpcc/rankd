import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase, type Application, type Fighter, type Profile } from '@/lib/supabase';
import { isPastEvent } from '@/lib/opportunityDate';
import { ShellLoading } from '@/components/app/AppShell';
import { Empty, Item, Tabs } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';
import Applicants from '@/components/offers/Applicants';
import MyOffers from '@/components/offers/MyOffers';
import OfferList from '@/components/offers/OfferList';
import OfferSheet from '@/components/offers/OfferSheet';
import { fits, isForBrands, OFFER_ICON, OFFER_SELECT, type Offer } from '@/components/offers/offers';

type Sent = Pick<Application, 'id' | 'status' | 'created_at' | 'opportunity_id'> & { offer: Offer | null };

/** Oportunidades del peleador: las que encajan con él, las enviadas y las suyas. */
export default function FighterOpportunities({ profile, fighter }: { profile: Profile; fighter: Fighter | null }) {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const view = params.get('tab') === 'applicants' ? 'respuestas' : params.get('ver') || 'parati';
  const go = (ver: string, extra = {}) => setParams({ tab: 'opportunities', ver, ...extra });
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [sent, setSent] = useState<Sent[]>([]);
  const [failed, setFailed] = useState(false);
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<Offer | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    const [o, a] = await Promise.all([
      supabase.from('opportunities').select(OFFER_SELECT).eq('status', 'open').neq('profile_id', profile.id).order('created_at', { ascending: false }),
      supabase.from('applications').select(`id, opportunity_id, status, created_at, offer:opportunities(${OFFER_SELECT})`).eq('fighter_profile_id', profile.id).order('created_at', { ascending: false }),
    ]);
    if (o.error) { setFailed(true); return; }
    setOffers(o.data as unknown as Offer[]);
    setSent((a.data || []) as unknown as Sent[]);
  }, [profile.id]);
  useEffect(() => { void load(); }, [load]);

  const live = useMemo(() => (offers || []).filter((o) => !isPastEvent(o.event_date) && !isForBrands(o)), [offers]);
  const mine = live.filter((o) => fits(o, fighter));
  const others = live.length - mine.length;
  const stateOf = (id: string) => { const s = sent.find((x) => x.opportunity_id === id); return s && t(s.status === 'pending' ? 'ap_of_sent' : `ap_of_${s.status}`); };

  const apply = async (message: string) => {
    const { data, error } = await supabase.from('applications')
      .insert({ opportunity_id: open!.id, fighter_profile_id: profile.id, message: message || null }).select('id, opportunity_id, status, created_at').maybeSingle();
    if (error || !data) { showToast(t('opp_toast_error'), 'error'); return false; }
    setSent((l) => [{ ...data, offer: open }, ...l]);
    showToast(t('ap_of_sent_ok'));
    return true;
  };

  const body = () => {
    if (view === 'respuestas') return <Applicants me={profile.id} onChat={(con) => setParams({ tab: 'messages', con })} />;
    if (view === 'mias') return <MyOffers profile={profile} start={{ type: 'sparring', discipline: fighter?.discipline }} onApplicants={(oferta) => go('respuestas', { oferta })} />;
    if (failed) return <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} />;
    if (!offers) return <ShellLoading />;
    if (view === 'enviadas') {
      return sent.length === 0 ? <Empty icon="ri-send-plane-line" title={t('ap_of_sent_none')} text={t('ap_of_sent_none_text')} action={t('ap_of_explore')} onAction={() => go('parati')} /> : (
        <div className="ap-list">
          {sent.map((s) => <Item key={s.id} icon={s.offer ? OFFER_ICON[s.offer.type] : 'ri-megaphone-line'} label={s.offer?.title || t('ap_of_gone')} hint={s.offer?.publisher?.full_name} value={stateOf(s.opportunity_id)} disabled={!s.offer} onClick={() => setOpen(s.offer)} />)}
        </div>
      );
    }
    const list = all ? live : mine;
    return (
      <>
        {list.length === 0
          ? <Empty icon="ri-megaphone-line" title={t('ap_of_none_for_you')} text={t('ap_of_none_for_you_text')} action={t('ap_of_publish_mine')} onAction={() => go('mias')} />
          : <OfferList offers={list} stateOf={(o) => stateOf(o.id)} onOpen={setOpen} />}
        {others > 0 && <button type="button" className="rk-nav-btn w-full mt-3" onClick={() => setAll(!all)}>{all ? t('ap_of_only_mine') : t('ap_of_show_others', { count: others })}</button>}
      </>
    );
  };

  const status = open ? stateOf(open.id) : undefined;
  return (
    <>
      <Tabs items={[{ id: 'parati', label: t('ap_of_tab_for_you') }, { id: 'enviadas', label: t('ap_of_tab_sent') }, { id: 'mias', label: t('ap_of_tab_mine') }]} value={view === 'respuestas' ? 'mias' : view} onChange={(v) => go(v)} />
      {body()}
      {open && (
        <OfferSheet offer={open} onClose={() => setOpen(null)} note={status || (open.status === 'closed' ? t('ap_of_closed_note') : undefined)}
          reply={status || open.status === 'closed' ? undefined : { label: t('ap_of_apply'), placeholder: t('op_msg_ph'), onSend: apply }} />
      )}
    </>
  );
}
