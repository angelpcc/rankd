import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import { isMissingTable } from '@/lib/dbState';
import { addDays, isoOf } from '@/lib/week';
import { ShellLoading } from '@/components/app/AppShell';
import { TrendBars } from '@/components/app/charts';
import { BlockHead, Empty } from '@/components/app/ui';

interface Ev { kind: string; product_id: string | null; created_at: string }

/** Cuánta gente ha visto la marca en el último mes y qué ha tocado. */
export default function BrandMetrics({ profile }: { profile: Profile }) {
  const { t, i18n } = useTranslation();
  const [events, setEvents] = useState<Ev[] | null>(null);
  const [names, setNames] = useState<Map<string, string>>(new Map());
  const [state, setState] = useState<'ok' | 'error' | 'missing'>('ok');

  const load = useCallback(async () => {
    const since = new Date(Date.now() - 30 * 864e5).toISOString();
    const [e, p] = await Promise.all([
      supabase.from('brand_events').select('kind, product_id, created_at').eq('org_profile_id', profile.id).gte('created_at', since),
      supabase.from('brand_products').select('id, name').eq('brand_profile_id', profile.id),
    ]);
    if (e.error) { setState(isMissingTable(e.error) ? 'missing' : 'error'); return; }
    setState('ok');
    setNames(new Map((p.data || []).map((x) => [x.id, x.name])));
    setEvents(e.data as Ev[]);
  }, [profile.id]);
  useEffect(() => { void load(); }, [load]);

  if (state === 'missing') return <Empty icon="ri-line-chart-line" title={t('mc_coming_soon_title')} text={t('mc_coming_soon_desc')} />;
  if (state === 'error') return <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} />;
  if (!events) return <ShellLoading />;
  if (events.length === 0) return <Empty icon="ri-line-chart-line" title={t('ap_vi_none')} text={t('ap_vi_none_text')} />;

  const count = (kind: string) => events.filter((e) => e.kind === kind).length;
  const days = Array.from({ length: 14 }, (_, i) => isoOf(addDays(new Date(), i - 13))).map((d) => ({
    label: new Date(`${d}T12:00:00`).toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'es-ES', { day: 'numeric', month: 'short' }),
    v: events.filter((e) => e.kind === 'view' && isoOf(new Date(e.created_at)) === d).length,
  }));
  const byProduct = new Map<string, number>();
  events.forEach((e) => { if (e.kind === 'product_click' && e.product_id) byProduct.set(e.product_id, (byProduct.get(e.product_id) || 0) + 1); });

  return (
    <>
      <div className="ap-figs">
        {([['view', 'ap_vi_views'], ['website_click', 'ap_vi_web'], ['product_click', 'ap_vi_buy']] as const).map(([k, l]) => <p key={k} className="ap-fig"><strong>{count(k)}</strong><span>{t(l)}</span></p>)}
      </div>
      <p className="ap-sub mt-2">{t('ap_vi_period')}</p>

      <BlockHead title={t('ap_vi_days')} />
      <TrendBars data={days} unit={t('ap_vi_unit')} />

      {byProduct.size > 0 && (
        <>
          <BlockHead title={t('ap_vi_products')} />
          <dl className="ap-facts">{[...byProduct].sort((a, b) => b[1] - a[1]).map(([id, n]) => <div key={id}><dt>{names.get(id) || t('ap_vi_gone')}</dt><dd>{n}</dd></div>)}</dl>
        </>
      )}
    </>
  );
}
