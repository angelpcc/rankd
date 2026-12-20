import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useBrands, type BrandWithItems } from '@/hooks/useBrands';
import { useSEO } from '@/hooks/useSEO';
import PublicPage from '@/components/app/PublicPage';
import { ShellLoading } from '@/components/app/AppShell';
import { Empty, Face, Item, ScreenHead } from '@/components/app/ui';

type Filter = 'all' | 'products' | 'services';
const PAGE = 20;

/** Las marcas y lo que ofrecen. */
export default function BrandsPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { brands, loading, error, refetch } = useBrands();
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');
  const [max, setMax] = useState(PAGE);
  useSEO({ title: `${t('ap_brands')} | RANKD`, description: t('ap_br_seo') });

  const term = q.trim().toLowerCase();
  const shown = brands.filter((b) => (filter === 'all' || b[filter].length > 0)
    && (!term || [b.name, b.category, b.description, ...b.products.map((p) => p.name), ...b.services.map((s) => s.title)].some((x) => x?.toLowerCase().includes(term))));
  const what = (b: BrandWithItems) => [b.category, b.products.length && t('ap_br_products', { count: b.products.length }), b.services.length && t('ap_br_services', { count: b.services.length })].filter(Boolean).join(' · ');
  // Sin de qué elegir, los filtros sobran.
  const both = brands.some((b) => b.products.length) && brands.some((b) => b.services.length);

  return (
    <PublicPage>
      <ScreenHead title={t('ap_brands')} sub={t('ap_br_sub')} />
      {error ? <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={refetch} /> : loading ? <ShellLoading /> : (
        <>
          {brands.length > 8 && <input type="search" className="ap-input mb-3" value={q} placeholder={t('ap_br_search')} aria-label={t('ap_br_search')} onChange={(e) => { setQ(e.target.value); setMax(PAGE); }} />}
          {both && (
            <div className="ap-chips ap-chips--page mb-4">
              {([['all', 'ap_all'], ['products', 'ap_products'], ['services', 'ap_services']] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => { setFilter(k); setMax(PAGE); }}>{t(l)}</button>)}
            </div>
          )}
          {shown.length === 0 ? <Empty icon="ri-store-2-line" title={t(brands.length ? 'ap_evp_none' : 'ap_br_empty')} /> : (
            <div className="ap-list">
              {shown.slice(0, max).map((b) => <Item key={b.id} lead={<Face name={b.name} src={b.logo_url} />} label={b.name} hint={what(b)} onClick={() => navigate(`/marca/${b.user_id}`)} />)}
            </div>
          )}
          {shown.length > max && <button type="button" className="rk-nav-btn w-full mt-3" onClick={() => setMax(max + PAGE)}>{t('ap_see_more')}</button>}
        </>
      )}
    </PublicPage>
  );
}
