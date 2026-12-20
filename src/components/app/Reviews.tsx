import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type OrgReview } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import BottomSheet from '@/components/base/BottomSheet';
import { BlockHead, Face, Field } from './ui';
import { showToast } from './toast';

type Row = OrgReview & { name: string | null; avatar: string | null };

function Stars({ n }: { n: number }) {
  const { t } = useTranslation();
  return <span className="rv-stars" role="img" aria-label={t('ap_rv_of5', { n })}>{[1, 2, 3, 4, 5].map((x) => <i key={x} aria-hidden className={x <= n ? 'ri-star-fill' : 'ri-star-line'} />)}</span>;
}

/**
 * Lo que dicen los peleadores que han trabajado con una marca o promotora. Solo
 * ellos pueden opinar (lo comprueba el servidor). Sin opiniones, no ocupa sitio.
 */
export default function Reviews({ orgId }: { orgId: string }) {
  const { t } = useTranslation();
  const { user, profile } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [can, setCan] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const mine = rows.find((r) => r.reviewer_profile_id === user?.id);
  const mayAsk = !!user && profile?.user_type === 'fighter' && user.id !== orgId;

  const load = useCallback(async () => {
    const { data } = await supabase.from('org_reviews').select('*').eq('org_profile_id', orgId).order('created_at', { ascending: false });
    const list = (data || []) as OrgReview[];
    const { data: people } = list.length ? await supabase.from('profiles').select('id, full_name, avatar_url').in('id', list.map((r) => r.reviewer_profile_id)) : { data: [] };
    setRows(list.map((r) => { const p = people?.find((x) => x.id === r.reviewer_profile_id); return { ...r, name: p?.full_name ?? null, avatar: p?.avatar_url ?? null }; }));
  }, [orgId]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!mayAsk) { setCan(null); return; }
    void supabase.rpc('rk_can_review', { p_org: orgId }).then(({ data }) => setCan((data as string | null) || null));
  }, [mayAsk, orgId]);

  if (rows.length === 0 && !can) return null;

  const start = () => { setRating(mine?.rating ?? 0); setComment(mine?.comment ?? ''); setOpen(true); };
  const done = (key: string) => { setOpen(false); showToast(t(key)); void load(); };
  const save = async () => {
    setBusy(true);
    const row = { org_profile_id: orgId, reviewer_profile_id: user!.id, rating, comment: comment.trim() || null, relationship: can, updated_at: new Date().toISOString() };
    const { error } = mine ? await supabase.from('org_reviews').update(row).eq('id', mine.id) : await supabase.from('org_reviews').insert(row);
    setBusy(false);
    if (error) { showToast(t('error_save'), 'error'); return; }
    done('rv_saved');
  };
  const remove = async () => {
    if (!window.confirm(t('ap_delete_ask', { what: t('rv_your_review') }))) return;
    const { error } = await supabase.from('org_reviews').delete().eq('id', mine!.id);
    if (error) { showToast(t('error_save'), 'error'); return; }
    done('rv_deleted');
  };

  return (
    <section>
      <BlockHead title={t('ap_rv_title')} action={can ? t(mine ? 'rv_edit' : 'ap_rv_give') : undefined} onAction={start} />
      {rows.length === 0 ? <p className="ap-sub">{t('ap_rv_first')}</p> : (
        <div className="ap-list">
          {rows.map((r) => (
            <div key={r.id} className="rv-row">
              <Face name={r.name} src={r.avatar} />
              <div><p>{r.name || '—'}</p><Stars n={r.rating} />{r.comment && <p className="ap-read">{r.comment}</p>}</div>
            </div>
          ))}
        </div>
      )}

      <BottomSheet open={open} onClose={() => setOpen(false)} title={t(mine ? 'rv_edit' : 'rv_leave')}
        footer={<button type="button" className="rk-cta w-full" disabled={busy || !rating} onClick={save}>{t(busy ? 'mc_saving' : 'mc_save')}</button>}>
        <div className="space-y-5">
          <div className="rv-pick" role="radiogroup" aria-label={t('rv_rating')}>
            {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={t('ap_rv_of5', { n })} onClick={() => setRating(n)}><i aria-hidden className={n <= rating ? 'ri-star-fill' : 'ri-star-line'} /></button>)}
          </div>
          <Field label={t('ap_rv_comment')}><textarea className="ap-input" rows={4} maxLength={600} value={comment} placeholder={t('rv_comment_ph')} onChange={(e) => setComment(e.target.value)} /></Field>
          {mine && <button type="button" className="rk-nav-btn w-full" onClick={remove}>{t('ap_delete')}</button>}
        </div>
      </BottomSheet>
    </section>
  );
}
