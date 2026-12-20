import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase, type Application, type Fighter, type Profile } from '@/lib/supabase';
import { openChat } from '@/lib/conversations';
import { recordOf, useTraits } from '@/lib/fighterOptions';
import BottomSheet from '@/components/base/BottomSheet';
import { ShellLoading } from '@/components/app/AppShell';
import { BlockHead, Empty, Face, Item } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';

type Row = Application & { person?: Profile; fighter?: Fighter };

/**
 * Quién ha respondido a tus ofertas. Arriba, los que esperan respuesta. Con
 * ?oferta= en la dirección, solo los de esa oferta.
 */
export default function Applicants({ me, onChat }: { me: string; onChat: (conversationId: string) => void }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const traits = useTraits();
  const [params, setParams] = useSearchParams();
  const offer = params.get('oferta');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [titles, setTitles] = useState<Map<string, string>>(new Map());
  const [failed, setFailed] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setFailed(false);
    const { data: offers, error } = await supabase.from('opportunities').select('id, title').eq('profile_id', me);
    if (error) { setFailed(true); return; }
    setTitles(new Map((offers || []).map((o) => [o.id, o.title])));
    const { data: apps } = offers?.length
      ? await supabase.from('applications').select('*').in('opportunity_id', offers.map((o) => o.id)).order('created_at', { ascending: false })
      : { data: [] };
    const ids = [...new Set((apps || []).map((a) => a.fighter_profile_id))];
    const [{ data: people }, { data: fighters }] = ids.length
      ? await Promise.all([supabase.from('profiles').select('*').in('id', ids), supabase.from('fighters').select('*').in('profile_id', ids)])
      : [{ data: [] }, { data: [] }];
    setRows(((apps || []) as Application[]).map((a) => ({
      ...a, person: people?.find((p) => p.id === a.fighter_profile_id), fighter: fighters?.find((f) => f.profile_id === a.fighter_profile_id),
    })));
  }, [me]);
  useEffect(() => { void load(); }, [load]);

  if (failed) return <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} />;
  if (!rows) return <ShellLoading />;

  const shown = rows.filter((r) => !offer || r.opportunity_id === offer);
  const waiting = shown.filter((r) => r.status === 'pending');
  const decided = shown.filter((r) => r.status !== 'pending');
  const open = rows.find((r) => r.id === openId);
  const nameOf = (r: Row) => r.person?.full_name || t('fd_fighter_fallback');
  const lineOf = (r: Row) => [r.fighter && traits(r.fighter), r.fighter && r.fighter.wins + r.fighter.losses + r.fighter.draws > 0 && recordOf(r.fighter)].filter(Boolean).join(' · ');

  const decide = async (r: Row, status: 'accepted' | 'rejected') => {
    setBusy(true);
    const { error } = await supabase.from('applications').update({ status }).eq('id', r.id);
    if (!error && status === 'accepted') await openChat(me, r.fighter_profile_id, { preview: t('ap_accept_msg') });
    setBusy(false);
    if (error) { showToast(t('error_save'), 'error'); return; }
    setRows((l) => l && l.map((x) => (x.id === r.id ? { ...x, status } : x)));
    showToast(t(status === 'accepted' ? 'ap_of_accepted_ok' : 'ap_of_rejected_ok'));
    if (status === 'rejected') setOpenId(null);
  };
  const chat = async (r: Row) => {
    setBusy(true);
    const id = await openChat(me, r.fighter_profile_id);
    setBusy(false);
    if (id) onChat(id); else showToast(t('ap_ms_fail'), 'error');
  };

  const list = (items: Row[]) => (
    <div className="ap-list">
      {items.map((r) => (
        <Item key={r.id} lead={<Face name={nameOf(r)} src={r.person?.avatar_url} />} label={nameOf(r)} hint={<>{lineOf(r)}{!offer && <><br />{titles.get(r.opportunity_id)}</>}</>}
          value={r.status === 'pending' ? undefined : t(`ap_of_${r.status}`)} onClick={() => setOpenId(r.id)} />
      ))}
    </div>
  );

  return (
    <>
      {offer && titles.get(offer) && (
        <p className="ap-note mb-3"><span className="flex-1">{titles.get(offer)}</span>
          <button type="button" className="ap-more" onClick={() => { const p = new URLSearchParams(params); p.delete('oferta'); setParams(p, { replace: true }); }}>{t('ap_of_see_all')}</button></p>
      )}
      {shown.length === 0 && <Empty icon="ri-user-received-line" title={t('ap_of_no_replies')} text={t('ap_of_no_replies_text')} />}
      {waiting.length > 0 && <><BlockHead title={t('ap_of_waiting')} />{list(waiting)}</>}
      {decided.length > 0 && <><BlockHead title={t('ap_of_decided')} />{list(decided)}</>}

      {open && (
        <BottomSheet open onClose={() => setOpenId(null)} title={nameOf(open)}
          footer={open.status === 'accepted' ? <button type="button" className="rk-cta w-full" disabled={busy} onClick={() => chat(open)}>{t('ap_ms_write')}</button> : (
            <div className="grid grid-cols-2 gap-2">
              {open.status === 'pending' && <button type="button" className="rk-nav-btn" disabled={busy} onClick={() => decide(open, 'rejected')}>{t('ap_of_reject')}</button>}
              <button type="button" className={open.status === 'pending' ? 'rk-cta' : 'rk-cta col-span-2'} disabled={busy} onClick={() => decide(open, 'accepted')}>{t('ap_of_accept')}</button>
            </div>
          )}>
          <div className="space-y-4">
            <p className="ap-sub">{[open.fighter && traits(open.fighter), open.person?.location].filter(Boolean).join(' · ')}</p>
            {open.fighter && (
              <div className="ap-figs ap-figs--raised">
                {([['wins', 'dash_fighter_wins'], ['losses', 'dash_fighter_losses'], ['draws', 'dash_fighter_draws'], ['kos', 'dash_fighter_kos']] as const).map(([k, l]) => (
                  <p key={k} className="ap-fig"><strong>{open.fighter![k] ?? 0}</strong><span>{t(l)}</span></p>
                ))}
              </div>
            )}
            {open.message && <div><p className="ap-legend">{t('ap_of_their_msg')}</p><p className="ap-read">{open.message}</p></div>}
            <div className="ap-list ap-list--raised">
              {open.fighter?.is_public && <Item icon="ri-user-line" label={t('ap_of_see_profile')} onClick={() => navigate(`/fighter/${open.fighter!.id}`)} />}
              {open.status !== 'accepted' && <Item icon="ri-chat-3-line" label={t('ap_ms_write')} onClick={() => chat(open)} />}
              {open.status === 'accepted' && <Item icon="ri-close-circle-line" label={t('ap_of_reject')} onClick={() => decide(open, 'rejected')} />}
            </div>
          </div>
        </BottomSheet>
      )}
    </>
  );
}
