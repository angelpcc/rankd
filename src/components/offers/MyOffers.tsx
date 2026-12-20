import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase, type Opportunity, type Profile } from '@/lib/supabase';
import { isPastEvent } from '@/lib/opportunityDate';
import { ShellLoading } from '@/components/app/AppShell';
import { Empty, Item } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';
import OfferForm from './OfferForm';
import OfferSheet from './OfferSheet';
import { OFFER_ICON, useOfferText, type Offer } from './offers';

/** Lo que has publicado: la lista, quién ha respondido y publicar otra. */
export default function MyOffers({ profile, start, onApplicants, onChanged }: {
  profile: Profile;
  /** Con qué empieza una oferta nueva (el tipo más normal de esa cuenta). */
  start: Partial<Opportunity>;
  onApplicants: (offerId: string) => void;
  onChanged?: () => void;
}) {
  const { t } = useTranslation();
  const { line } = useOfferText();
  const [items, setItems] = useState<Opportunity[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [replies, setReplies] = useState<Record<string, number>>({});
  const [open, setOpen] = useState<Offer | null>(null);
  const [params, setParams] = useSearchParams();
  const [form, setForm] = useState<Partial<Opportunity> | null>(params.has('nueva') ? start : null);
  const closeForm = () => { setForm(null); if (params.has('nueva')) setParams((p) => { p.delete('nueva'); return p; }, { replace: true }); };

  const load = useCallback(async () => {
    setFailed(false);
    const { data, error } = await supabase.from('opportunities').select('*').eq('profile_id', profile.id).order('created_at', { ascending: false });
    if (error) { setFailed(true); return; }
    setItems(data || []);
    if (!data?.length) return;
    const { data: apps } = await supabase.from('applications').select('opportunity_id').in('opportunity_id', data.map((o) => o.id));
    const n: Record<string, number> = {};
    (apps || []).forEach((a) => { n[a.opportunity_id] = (n[a.opportunity_id] || 0) + 1; });
    setReplies(n);
  }, [profile.id]);
  useEffect(() => { void load(); }, [load]);

  const toggle = async (o: Opportunity) => {
    const status = o.status === 'open' ? 'closed' : 'open';
    const { error } = await supabase.from('opportunities').update({ status }).eq('id', o.id);
    if (error) { showToast(t('error_save'), 'error'); return; }
    setItems((l) => l && l.map((x) => (x.id === o.id ? { ...x, status } : x)));
    setOpen(null);
    showToast(t(status === 'open' ? 'ap_of_reopened' : 'ap_of_closed_ok'));
    onChanged?.();
  };
  const remove = async (o: Opportunity) => {
    if (!window.confirm(t('ap_delete_ask', { what: o.title }))) return;
    const { error } = await supabase.from('opportunities').delete().eq('id', o.id);
    if (error) { showToast(t('error_save'), 'error'); return; }
    setItems((l) => l && l.filter((x) => x.id !== o.id));
    setOpen(null);
    onChanged?.();
  };
  const saved = (o: Opportunity) => {
    setItems((l) => (l?.some((x) => x.id === o.id) ? l.map((x) => (x.id === o.id ? o : x)) : [o, ...(l || [])]));
    closeForm();
    onChanged?.();
  };

  if (failed) return <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} />;
  if (!items) return <ShellLoading />;

  return (
    <>
      <button type="button" className="rk-cta w-full" onClick={() => setForm(start)}>{t('ap_new_offer')}</button>
      <div className="mt-4">
        {items.length === 0 ? <Empty icon="ri-megaphone-line" title={t('ap_of_none')} text={t(profile.user_type === 'fighter' ? 'ap_of_none_fighter' : 'ap_offers_empty')} /> : (
          <div className="ap-list">
            {items.map((o) => (
              <Item key={o.id} icon={OFFER_ICON[o.type]} label={o.title} hint={line(o)} onClick={() => setOpen(o)}
                value={replies[o.id] ? <b style={{ color: 'var(--text)' }}>{t('ap_of_replies', { count: replies[o.id] })}</b> : o.status === 'closed' ? t('ap_of_closed') : undefined} />
            ))}
          </div>
        )}
      </div>

      {open && (
        <OfferSheet offer={open} onClose={() => setOpen(null)}
          note={open.status === 'closed' ? t('ap_of_closed_note') : isPastEvent(open.event_date) ? t('ap_of_past_note') : undefined}
          footer={(
            <div className="grid grid-cols-3 gap-2">
              <button type="button" className="rk-nav-btn" onClick={() => { setForm(open); setOpen(null); }}>{t('ap_pl_edit')}</button>
              <button type="button" className="rk-nav-btn" onClick={() => toggle(open)}>{t(open.status === 'open' ? 'ap_of_close' : 'ap_of_reopen')}</button>
              <button type="button" className="rk-nav-btn" onClick={() => remove(open)}>{t('ap_delete')}</button>
            </div>
          )}>
          <div className="ap-list ap-list--raised">
            <Item icon="ri-user-received-line" label={t('ap_of_who_replied')} value={replies[open.id] || 0} disabled={!replies[open.id]} onClick={() => onApplicants(open.id)} />
          </div>
        </OfferSheet>
      )}
      {form && <OfferForm profileId={profile.id} start={form} onClose={closeForm} onSaved={saved} />}
    </>
  );
}
