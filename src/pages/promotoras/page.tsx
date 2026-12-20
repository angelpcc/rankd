import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { isPastEvent } from '@/lib/opportunityDate';
import { useSEO } from '@/hooks/useSEO';
import PublicPage from '@/components/app/PublicPage';
import { ShellLoading } from '@/components/app/AppShell';
import { Empty, Face, Item, ScreenHead } from '@/components/app/ui';

interface Row { id: string; type: string; name: string; logo: string | null; place: string | null; events: number }
type Kind = 'promoter' | 'gym' | 'manager';

const KINDS: Kind[] = ['promoter', 'gym', 'manager'];
const PAGE = 20;

/** Promotoras, gimnasios y managers. Primero los que tienen algo en marcha. */
export default function PromotorasPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [kind, setKind] = useState<Kind | 'all'>('all');
  const [q, setQ] = useState('');
  const [max, setMax] = useState(PAGE);
  useSEO({ title: `${t('ap_or_title')} | RANKD`, description: t('ap_or_seo') });

  const load = useCallback(async () => {
    setFailed(false);
    // Las marcas tienen su propia lista.
    const { data: orgs, error } = await supabase.from('organizations').select('*').eq('is_public', true).neq('org_type', 'brand').order('created_at', { ascending: false });
    if (error) { setFailed(true); return; }
    const ids = (orgs || []).map((o) => o.profile_id).filter(Boolean);
    const [p, e] = ids.length ? await Promise.all([
      supabase.from('profiles').select('id, full_name, avatar_url, location, user_type').in('id', ids),
      supabase.from('organization_events').select('*').in('org_profile_id', ids),
    ]) : [{ data: [] }, { data: [] }];
    setRows((orgs || []).map((o) => {
      const pr = p.data?.find((x) => x.id === o.profile_id);
      return { id: o.profile_id, type: KINDS.find((k) => k === pr?.user_type) || o.org_type || 'organizer', name: o.org_name || pr?.full_name || '—', logo: pr?.avatar_url || null, place: pr?.location || null,
        events: (e.data || []).filter((x) => x.org_profile_id === o.profile_id && x.status !== 'draft' && !isPastEvent(x.event_date)).length };
    }).sort((a, b) => b.events - a.events));
  }, []);
  useEffect(() => { void load(); }, [load]);

  const term = q.trim().toLowerCase();
  const shown = (rows || []).filter((r) => (kind === 'all' || r.type === kind) && (!term || `${r.name} ${r.place || ''}`.toLowerCase().includes(term)));
  const kinds = KINDS.filter((k) => rows?.some((r) => r.type === k));

  return (
    <PublicPage>
      <ScreenHead title={t('ap_or_title')} sub={t('ap_or_sub')} />
      {failed ? <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} /> : !rows ? <ShellLoading /> : (
        <>
          {rows.length > 8 && <input type="search" className="ap-input mb-3" value={q} placeholder={t('ap_or_search')} aria-label={t('ap_or_search')} onChange={(e) => { setQ(e.target.value); setMax(PAGE); }} />}
          {kinds.length > 1 && (
            <div className="ap-chips ap-chips--page mb-4">
              <button type="button" aria-pressed={kind === 'all'} onClick={() => setKind('all')}>{t('ap_all')}</button>
              {kinds.map((k) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => { setKind(k); setMax(PAGE); }}>{t(`ap_or_${k}s`)}</button>)}
            </div>
          )}
          {shown.length === 0 ? <Empty icon="ri-building-line" title={t(rows.length ? 'ap_evp_none' : 'ap_or_empty')} /> : (
            <div className="ap-list">
              {shown.slice(0, max).map((r) => <Item key={r.id} lead={<Face name={r.name} src={r.logo} />} label={r.name} hint={[t(`ap_or_${r.type}`), r.place].filter(Boolean).join(' · ')} value={r.events ? t('ap_or_events', { count: r.events }) : undefined} onClick={() => navigate(`/promotora/${r.id}`)} />)}
            </div>
          )}
          {shown.length > max && <button type="button" className="rk-nav-btn w-full mt-3" onClick={() => setMax(max + PAGE)}>{t('ap_see_more')}</button>}
        </>
      )}
    </PublicPage>
  );
}
