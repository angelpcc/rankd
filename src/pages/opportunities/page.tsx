import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { openChat } from '@/lib/conversations';
import { isPastEvent } from '@/lib/opportunityDate';
import { useAuth } from '@/hooks/useAuth';
import { useSEO } from '@/hooks/useSEO';
import PublicPage from '@/components/app/PublicPage';
import { ShellLoading } from '@/components/app/AppShell';
import { Empty, ScreenHead } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';
import OfferList from '@/components/offers/OfferList';
import OfferSheet, { type Reply } from '@/components/offers/OfferSheet';
import { isForBrands, OFFER_SELECT, type Offer } from '@/components/offers/offers';

/** Todas las ofertas abiertas. Se ven sin cuenta; para responder hay que entrar. */
export default function OpportunitiesPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { user, profile } = useAuth();
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [sent, setSent] = useState<string[]>([]);
  useSEO({ title: `${t('dash_tab_opportunities')} | RANKD`, description: t('ap_of_seo') });

  const load = useCallback(async () => {
    setFailed(false);
    const { data, error } = await supabase.from('opportunities').select(OFFER_SELECT).eq('status', 'open').order('created_at', { ascending: false });
    if (error) { setFailed(true); return; }
    setOffers((data as unknown as Offer[]).filter((o) => !isPastEvent(o.event_date)));
  }, []);
  useEffect(() => { void load(); }, [load]);
  // Cuál está abierta va en la dirección: así se puede enlazar una oferta suelta.
  const open = offers?.find((o) => o.id === params.get('oferta')) ?? null;
  const setOpen = (o: Offer | null) => setParams(o ? { oferta: o.id } : {}, { replace: !o });
  useEffect(() => {
    if (!user) return;
    void supabase.from('applications').select('opportunity_id').eq('fighter_profile_id', user.id).then(({ data }) => setSent((data || []).map((a) => a.opportunity_id)));
  }, [user]);

  const apply = async (message: string) => {
    const { error } = await supabase.from('applications').insert({ opportunity_id: open!.id, fighter_profile_id: user!.id, message: message || null });
    if (error) { showToast(t('opp_toast_error'), 'error'); return false; }
    setSent((l) => [...l, open!.id]);
    showToast(t('ap_of_sent_ok'));
    return true;
  };
  const write = async (first: string) => {
    const con = await openChat(user!.id, open!.profile_id, { first });
    if (!con) { showToast(t('ap_ms_fail'), 'error'); return false; }
    navigate(`/dashboard?tab=messages&con=${con}`);
    return true;
  };

  // Quién puede responder: las marcas a quien busca patrocinador, los peleadores al resto.
  const replyTo = (o: Offer): Reply | undefined => {
    if (!profile || o.profile_id === user?.id || sent.includes(o.id)) return undefined;
    if (isForBrands(o)) return profile.user_type === 'brand' ? { label: t('ap_ms_write'), required: true, start: t('ap_sp_first', { what: o.title }), placeholder: '', onSend: write } : undefined;
    return profile.user_type === 'fighter' ? { label: t('ap_of_apply'), placeholder: t('op_msg_ph'), onSend: apply } : undefined;
  };
  const noteOf = (o: Offer) => {
    if (sent.includes(o.id)) return t('ap_of_sent');
    if (o.profile_id === user?.id) return t('ap_of_yours');
    if (profile && !replyTo(o)) return t(isForBrands(o) ? 'ap_of_for_brands' : 'ap_of_for_fighters');
    return undefined;
  };

  return (
    <PublicPage>
      <ScreenHead title={t('dash_tab_opportunities')} sub={t('ap_of_sub')} />
      {failed ? <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} />
        : !offers ? <ShellLoading />
          : offers.length === 0 ? <Empty icon="ri-megaphone-line" title={t('opp_none_title')} text={t('opp_none_desc')} />
            : <OfferList offers={offers} onOpen={setOpen} stateOf={(o) => (sent.includes(o.id) ? t('ap_of_sent') : undefined)} />}
      {open && (
        <OfferSheet offer={open} onClose={() => setOpen(null)} reply={replyTo(open)} note={noteOf(open)}
          footer={user ? undefined : <button type="button" className="rk-cta w-full" onClick={() => navigate('/auth')}>{t('ap_of_login')}</button>} />
      )}
    </PublicPage>
  );
}
