import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile, type Opportunity } from '@/lib/supabase';
import AppShell, { ShellLoading } from '@/components/app/AppShell';
import MeScreen, { MeHeader } from '@/components/app/MeScreen';
import { BlockHead, Empty, Item, ScreenHead, SwitchRow, Tabs } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';
import FighterFinder from '@/components/app/FighterFinder';
import Applicants from '@/components/offers/Applicants';
import MyOffers from '@/components/offers/MyOffers';
import OrgProfileForm, { type OrgRow } from './OrgProfileForm';
import BrandEventSearch from './BrandEventSearch';
import BrandProducts from './BrandProducts';
import BrandServices from './BrandServices';
import BrandMetrics from './BrandMetrics';
import MessagesPanel from './messages/MessagesPanel';
import VerificationPanel from './VerificationPanel';

// Panel de marca: vender (Catálogo) y patrocinar (Patrocinios, Peleadores).

type BrandType = 'product' | 'service' | 'both';
interface BrandRow { id: string; type: BrandType | null; is_public: boolean | null }

export default function BrandDashboard({ profile: initial }: { profile: Profile }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [profile, setProfile] = useState(initial);
  const [org, setOrg] = useState<OrgRow | null>(null);
  const [brand, setBrand] = useState<BrandRow | null>(null);
  const [opps, setOpps] = useState<Opportunity[]>([]);
  const [catalog, setCatalog] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const tab = params.get('tab') || 'overview';
  const open = (id: string) => setParams(id === 'overview' ? {} : { tab: id });
  const back = () => open('perfil');
  const chat = (con: string) => setParams({ tab: 'messages', con });

  useEffect(() => { window.scrollTo(0, 0); }, [tab]);

  const load = useCallback(async () => {
    const [{ data: orgData }, { data: oppData }, { data: brandData }] = await Promise.all([
      supabase.from('organizations').select('*').eq('profile_id', initial.id).maybeSingle(),
      supabase.from('opportunities').select('*').eq('profile_id', initial.id).order('created_at', { ascending: false }),
      supabase.from('brands').select('id, type, is_public').eq('user_id', initial.id).maybeSingle(),
    ]);
    if (orgData) setOrg(orgData);
    if (brandData) setBrand(brandData as BrandRow);
    setOpps(oppData || []);
    const mine = (table: string) => supabase.from(table).select('id', { count: 'exact', head: true }).eq('brand_profile_id', initial.id);
    const kind = brandData?.type || 'product';
    const counts = await Promise.all([kind !== 'service' ? mine('brand_products') : null, kind !== 'product' ? mine('brand_services') : null]);
    setCatalog(counts.reduce((n, r) => n + (r?.count || 0), 0));
    setLoading(false);
  }, [initial.id]);

  useEffect(() => { void load(); }, [load]);

  const type: BrandType = brand?.type || 'product';
  const isPublic = !!brand?.is_public;
  const name = org?.org_name || profile.full_name || t('dash_org_type_brand');

  const togglePublic = async (next: boolean) => {
    if (busy) return;
    if (next && (!org?.org_name?.trim() || !org.description?.trim())) {
      showToast(t(!org?.org_name?.trim() ? 'dash_brand_validation_name' : 'dash_brand_validation_desc'), 'error');
      open('profile');
      return;
    }
    setBusy(true);
    const now = new Date().toISOString();
    const { data, error } = brand
      ? await supabase.from('brands').update({ is_public: next, updated_at: now }).eq('id', brand.id).select('id, type, is_public').maybeSingle()
      // La marca todavía no tiene ficha pública: se crea al publicar.
      : await supabase.from('brands').insert({
        user_id: profile.id, name, email: '', description: org?.description?.trim() || '',
        is_public: true, status: 'approved', type, updated_at: now,
      }).select('id, type, is_public').maybeSingle();
    setBusy(false);
    if (error) { showToast(t('dash_brand_visibility_error'), 'error'); return; }
    setBrand((data as BrandRow | null) ?? (brand && { ...brand, is_public: next }));
    showToast(t(next ? 'dash_brand_published_ok' : 'dash_brand_hidden_ok'));
  };

  const openOpps = opps.filter((o) => o.status === 'open');

  const overview = () => (
    <>
      <ScreenHead title={name} sub={org?.industry || t('dash_org_type_brand')} />

      {!isPublic && (
        <div className="ap-note mb-3">
          <i aria-hidden className="ri-eye-off-line" />
          <p className="flex-1">{t('ap_hidden_note')}</p>
          <button type="button" className="rk-nav-btn" disabled={busy} onClick={() => togglePublic(true)}>{t('ap_publish')}</button>
        </div>
      )}

      <div className="ap-figs">
        <button type="button" className="ap-fig" onClick={() => open('catalogo')}><strong>{catalog}</strong><span>{t('ap_fig_catalog', { count: catalog })}</span></button>
        <button type="button" className="ap-fig" onClick={() => open('sponsorships')}><strong>{openOpps.length}</strong><span>{t('ap_fig_offers', { count: openOpps.length })}</span></button>
        <button type="button" className="ap-fig" onClick={() => open('profile')}><strong>{org?.fighters_managed || 0}</strong><span>{t('ap_fig_sponsored', { count: org?.fighters_managed || 0 })}</span></button>
      </div>

      <button type="button" className="rk-cta w-full mt-4" onClick={() => open('talent')}>{t('ap_find_fighters')}</button>

      <BlockHead title={t('dash_brand_group_sponsor')} action={opps.length ? t('dash_brand_view_all') : undefined} onAction={() => open('sponsorships')} />
      {opps.length === 0 ? (
        <Empty icon="ri-hand-coin-line" title={t('ap_sponsor_empty')} text={t('ap_sponsor_empty_text')} action={t('dash_brand_fn2_publish')} onAction={() => open('sponsorships')} />
      ) : (
        <div className="ap-list">
          {opps.slice(0, 4).map((o) => (
            <Item key={o.id} icon="ri-hand-coin-line" label={o.title} hint={o.location || undefined}
              value={t(o.status === 'open' ? 'dash_brand_opp_active' : 'dash_brand_opp_closed')} onClick={() => open('sponsorships')} />
          ))}
        </div>
      )}

      <BlockHead title={t('dash_brand_group_storefront')} />
      <div className="ap-list">
        <Item icon="ri-store-2-line" label={t('ap_nav_catalog')} onClick={() => open('catalogo')} />
        <Item icon="ri-line-chart-line" label={t('ap_visits')} onClick={() => open('metrics')} />
        {isPublic && <Item icon="ri-external-link-line" label={t('ap_see_public')} onClick={() => navigate('/brands')} />}
      </div>
    </>
  );

  const me = () => (
    <MeScreen profile={profile}>
      <MeHeader name={name} avatar={profile.avatar_url} line={[org?.industry || t('dash_org_type_brand'), profile.location].filter(Boolean).join(' · ')} onEdit={() => open('profile')} />
      <div className="ap-list">
        <SwitchRow label={t('ap_visible')} hint={t(isPublic ? 'ap_visible_on' : 'ap_visible_off')} on={isPublic} disabled={busy} onChange={togglePublic} />
        <Item icon="ri-shield-check-line" label={t('dash_org_tab_verification')} value={t(`ap_verif_${profile.verification_status || 'unverified'}`)} onClick={() => open('verification')} />
      </div>
    </MeScreen>
  );

  // Catálogo reúne productos, servicios y visitas. Solo salen los que tocan.
  const catalogTabs = [
    ...(type !== 'service' ? [{ id: 'products', label: t('ap_products') }] : []),
    ...(type !== 'product' ? [{ id: 'services', label: t('ap_services') }] : []),
    { id: 'metrics', label: t('ap_visits') },
  ];
  const catalogTab = tab === 'catalogo' || !catalogTabs.some((x) => x.id === tab) ? catalogTabs[0].id : tab;
  const sponsorTabs = <Tabs items={[{ id: 'sponsorships', label: t('ap_my_offers') }, { id: 'applicants', label: t('dash_org_tab_applicants') }, { id: 'events', label: t('ap_nav_events') }]} value={tab} onChange={open} />;

  const screen = () => {
    switch (tab) {
      case 'perfil': return me();
      case 'profile': return (
        <>
          <ScreenHead title={t('ap_edit_profile')} onBack={back} />
          <OrgProfileForm profile={profile} org={org} onAvatar={(url) => setProfile((p) => ({ ...p, avatar_url: url }))}
            onSaved={(p, o) => { setProfile(p); setOrg(o); back(); }} />
        </>
      );
      case 'catalogo': case 'products': case 'services': case 'metrics': return (
        <>
          <ScreenHead title={t('ap_nav_catalog')} />
          <Tabs items={catalogTabs} value={catalogTab} onChange={open} />
          {catalogTab === 'products' && <BrandProducts profile={profile} showToast={showToast} />}
          {catalogTab === 'services' && <BrandServices profile={profile} showToast={showToast} />}
          {catalogTab === 'metrics' && <BrandMetrics profile={profile} />}
        </>
      );
      case 'talent': return <><ScreenHead title={t('ap_nav_fighters')} /><FighterFinder forBrands /></>;
      case 'sponsorships': return <><ScreenHead title={t('ap_sponsorships')} />{sponsorTabs}<MyOffers profile={profile} start={{ type: 'patrocinio' }} onApplicants={(oferta) => setParams({ tab: 'applicants', oferta })} onChanged={load} /></>;
      case 'applicants': return <><ScreenHead title={t('ap_sponsorships')} />{sponsorTabs}<Applicants me={profile.id} onChat={chat} /></>;
      case 'events': return <><ScreenHead title={t('ap_sponsorships')} />{sponsorTabs}<BrandEventSearch me={profile.id} onChat={chat} /></>;
      case 'messages': return <><ScreenHead title={t('dash_org_tab_messages')} /><MessagesPanel currentUserId={profile.id} /></>;
      case 'verification': return <><ScreenHead title={t('dash_org_tab_verification')} onBack={back} /><VerificationPanel profile={profile} showToast={showToast} onUpdate={load} /></>;
      default: return overview();
    }
  };

  const wide = ['catalogo', 'products', 'services', 'metrics', 'messages'].includes(tab);
  return (
    <AppShell profile={profile} section={`marca-${tab}`} wide={wide}>
      {loading ? <ShellLoading /> : screen()}
    </AppShell>
  );
}
