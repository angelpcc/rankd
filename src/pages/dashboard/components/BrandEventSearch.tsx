import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { openChat } from '@/lib/conversations';
import { isPastEvent } from '@/lib/opportunityDate';
import { ShellLoading } from '@/components/app/AppShell';
import { Empty } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';
import OfferList from '@/components/offers/OfferList';
import OfferSheet from '@/components/offers/OfferSheet';
import { isForBrands, OFFER_SELECT, type Offer } from '@/components/offers/offers';

/** Eventos y clubes que buscan patrocinador. Responder abre una conversación de verdad. */
export default function BrandEventSearch({ me, onChat }: { me: string; onChat: (conversationId: string) => void }) {
  const { t } = useTranslation();
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState<Offer | null>(null);

  const load = useCallback(async () => {
    setFailed(false);
    const { data, error } = await supabase.from('opportunities').select(OFFER_SELECT).eq('status', 'open').eq('type', 'patrocinio').neq('profile_id', me).order('event_date', { ascending: true });
    if (error) { setFailed(true); return; }
    setOffers((data as unknown as Offer[]).filter((o) => isForBrands(o) && !isPastEvent(o.event_date)));
  }, [me]);
  useEffect(() => { void load(); }, [load]);

  const write = async (first: string) => {
    const id = await openChat(me, open!.profile_id, { first });
    if (!id) { showToast(t('ap_ms_fail'), 'error'); return false; }
    onChat(id);
    return true;
  };

  if (failed) return <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} />;
  if (!offers) return <ShellLoading />;
  return (
    <>
      {offers.length === 0 ? <Empty icon="ri-calendar-event-line" title={t('ap_sp_none')} text={t('ap_sp_none_text')} /> : <OfferList offers={offers} onOpen={setOpen} />}
      {open && <OfferSheet offer={open} onClose={() => setOpen(null)} reply={{ label: t('ap_ms_write'), required: true, start: t('ap_sp_first', { what: open.title }), placeholder: '', onSend: write }} />}
    </>
  );
}
