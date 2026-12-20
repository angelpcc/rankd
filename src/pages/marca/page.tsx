import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase, type Brand, type BrandProduct, type BrandService, type Profile } from '@/lib/supabase';
import { isAdminEmail } from '@/lib/admin';
import { trackBrandProductClick, trackBrandView, trackBrandWebsiteClick } from '@/lib/trackBrand';
import { useAuth } from '@/hooks/useAuth';
import { useSEO } from '@/hooks/useSEO';
import PublicPage, { BackLink, OrgTop } from '@/components/app/PublicPage';
import Reviews from '@/components/app/Reviews';
import { ShellLoading } from '@/components/app/AppShell';
import { BlockHead, Empty, Facts, Item } from '@/components/app/ui';

interface Sheet {
  profile: Profile; brand: Brand | null; products: BrandProduct[]; services: BrandService[];
  budget?: string | null; disciplines?: string[]; rating: { avg: number; n: number } | null;
}

/** La ficha de una marca: qué vende, a quién patrocina y cómo llegar a su web. */
export default function MarcaPublicPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'error'>('loading');
  const name = sheet?.brand?.name || sheet?.profile.full_name || '';
  useSEO({ title: `${name || t('ap_brands')} | RANKD`, description: sheet?.brand?.description || t('ap_br_seo') });

  const load = useCallback(async () => {
    setState('loading');
    const { data: profile, error } = await supabase.from('profiles').select('*').eq('id', id!).maybeSingle();
    if (error && error.code !== '22P02') { setState('error'); return; }
    if (profile?.user_type !== 'brand') { setState('missing'); return; }
    const [b, p, s, o, r] = await Promise.all([
      supabase.from('brands').select('*').eq('user_id', id!).maybeSingle(),
      supabase.from('brand_products').select('*').eq('brand_profile_id', id!).order('created_at', { ascending: false }),
      supabase.from('brand_services').select('*').eq('brand_profile_id', id!).order('created_at', { ascending: false }),
      supabase.from('organizations').select('*').eq('profile_id', id!).maybeSingle(),
      supabase.from('org_rating_summary').select('avg_rating, review_count').eq('org_profile_id', id!).maybeSingle(),
    ]);
    setSheet({
      profile, brand: b.data, products: p.data || [], services: s.data || [], budget: o.data?.sponsorship_budget,
      disciplines: Array.isArray(o.data?.target_disciplines) ? o.data.target_disciplines : [], rating: r.data && { avg: Number(r.data.avg_rating) || 0, n: r.data.review_count || 0 },
    });
    setState('ready');
  }, [id]);
  useEffect(() => { void load(); }, [load]);

  const own = !!user && user.id === id;
  const hidden = state === 'ready' && !sheet?.brand?.is_public && !own && !isAdminEmail(user?.email);
  // Cuenta la visita cuando ya se sabe quién mira: la propia marca no suma.
  const visited = state === 'ready' && !hidden && !authLoading && !own;
  useEffect(() => { if (visited) trackBrandView(id!); }, [visited, id]);

  if (state !== 'ready' || !sheet || hidden) {
    return (
      <PublicPage>
        {state === 'loading' ? <ShellLoading />
          : state === 'error' ? <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} />
            : <Empty icon="ri-store-2-line" title={t('pp_not_found')} text={t('pp_not_found_desc')} action={t('ap_brands')} onAction={() => navigate('/brands')} />}
      </PublicPage>
    );
  }

  const { profile, brand, products, services } = sheet;
  const site = (profile.website || brand?.website)?.trim();
  const web = site && (/^https?:\/\//i.test(site) ? site : `https://${site}`);

  return (
    <PublicPage>
      <BackLink to="/brands" />
      <OrgTop name={name || '—'} logo={brand?.logo_url || profile.avatar_url} icon="ri-store-2-line" verified={profile.verified} line={[brand?.category, profile.location].filter(Boolean).join(' · ')} rating={sheet.rating} />
      {web && <a className="rk-cta w-full mb-4" href={web} target="_blank" rel="nofollow noopener noreferrer" onClick={() => { if (!own) trackBrandWebsiteClick(profile.id); }}>{t('pp_visit_web')}</a>}
      {brand?.description && <p className="ap-read" style={{ whiteSpace: 'pre-wrap' }}>{brand.description}</p>}

      {products.length > 0 && (
        <>
          <BlockHead title={t('ap_products')} />
          <div className="pr-grid">
            {products.map((p) => {
              const inner = (
                <>
                  {p.image_url ? <img src={p.image_url} alt="" loading="lazy" /> : <span aria-hidden><i className="ri-shopping-bag-line" /></span>}
                  <b>{p.name}</b>
                  {p.price && <small>{p.price}</small>}
                </>
              );
              return p.external_link
                ? <a key={p.id} href={p.external_link} target="_blank" rel="nofollow noopener noreferrer" onClick={() => { if (!own) trackBrandProductClick(profile.id, p.id); }}>{inner}</a>
                : <div key={p.id}>{inner}</div>;
            })}
          </div>
        </>
      )}

      {services.length > 0 && (
        <>
          <BlockHead title={t('ap_services')} />
          <div className="ap-list">
            {services.map((s) => <Item key={s.id} icon="ri-service-line" label={s.title} hint={s.description || s.category} value={s.price || undefined} href={s.contact_link || undefined} disabled={!s.contact_link} />)}
          </div>
        </>
      )}

      {(!!sheet.disciplines?.length || sheet.budget) && (
        <>
          <BlockHead title={t('pp_sponsor_title')} />
          <Facts items={[[t('pp_disciplines'), sheet.disciplines?.join(', ')], [t('pp_budget'), sheet.budget]]} />
        </>
      )}
      <Reviews orgId={profile.id} />
    </PublicPage>
  );
}
