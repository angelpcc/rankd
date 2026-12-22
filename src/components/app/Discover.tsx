import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase, type Brand, type Fighter, type OpportunityType, type Profile } from '@/lib/supabase';
import { isPastEvent } from '@/lib/opportunityDate';
import { initialsOf } from '@/lib/initials';
import { loadNews, type News } from '@/lib/news';
import { fits, isForBrands, OFFER_SELECT, useOfferText, type Offer } from '@/components/offers/offers';
import { PhotoTile } from './Tiles';
import { BlockHead } from './ui';

// Lo que hay en Rankd más allá de lo tuyo, a la vista en el Perfil. Todo sale
// de datos reales: si no hay ofertas o no cargan las noticias, queda la puerta.

const OFFER_PHOTO: Record<OpportunityType, string> = {
  combate: 'evento', sparring: 'sparring', campamento: 'saco-480', entrenamiento: 'fuerza', contrato: 'silueta', patrocinio: 'marca', scouting: 'guantes',
};

/** Ofertas abiertas que encajan con el peleador; si no hay, las demás. */
export function OffersStrip({ profile, fighter }: { profile: Profile; fighter: Fighter | null }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { when, typeOf } = useOfferText();
  const [offers, setOffers] = useState<Offer[] | null>(null);
  useEffect(() => {
    let alive = true;
    void supabase.from('opportunities').select(OFFER_SELECT).eq('status', 'open').neq('profile_id', profile.id).order('created_at', { ascending: false }).limit(40)
      .then(({ data }) => { if (alive) setOffers(((data || []) as unknown as Offer[]).filter((o) => !isPastEvent(o.event_date) && !isForBrands(o))); });
    return () => { alive = false; };
  }, [profile.id]);
  const mine = (offers || []).filter((o) => fits(o, fighter));
  const shown = (mine.length ? mine : offers || []).slice(0, 8);
  return (
    <>
      <BlockHead title={t('dash_tab_opportunities')} action={t('ap_dv_all')} onAction={() => navigate('/dashboard/fighter?tab=opportunities')} />
      {!offers ? <div className="dv-wait" /> : shown.length === 0 ? <PhotoTile image="evento" label={t('ap_dv_no_offers')} hint={t('ap_dv_no_offers_hint')} onClick={() => navigate('/dashboard/fighter?tab=opportunities&ver=mias')} /> : (
        <ul className="dv">
          {shown.map((o) => (
            <li key={o.id}>
              <button type="button" className="dv-card" data-kind="offer" onClick={() => navigate(`/opportunities?oferta=${o.id}`)}>
                <span className="dv-pic"><img src={`/images/${OFFER_PHOTO[o.type] || 'guantes'}.webp`} alt="" loading="lazy" /><span className="dv-tag">{typeOf(o)}</span></span>
                <span className="dv-body"><b>{o.title}</b><small>{[o.location, when(o)].filter(Boolean).join(' · ') || o.publisher?.full_name}</small></span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

type BrandRow = Pick<Brand, 'id' | 'user_id' | 'name' | 'category' | 'logo_url'>;

/** Las marcas, con su logo. */
export function BrandsStrip() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [brands, setBrands] = useState<BrandRow[] | null>(null);
  useEffect(() => {
    let alive = true;
    void supabase.from('brands').select('id, user_id, name, category, logo_url').eq('is_public', true).order('created_at', { ascending: false }).limit(12)
      .then(({ data }) => { if (alive) setBrands((data || []) as BrandRow[]); });
    return () => { alive = false; };
  }, []);
  return (
    <>
      <BlockHead title={t('ap_brands')} action={t('ap_dv_all')} onAction={() => navigate('/brands')} />
      {!brands ? <div className="dv-wait" style={{ height: 140 }} /> : brands.length === 0 ? <PhotoTile image="marca" label={t('ap_dv_brands')} onClick={() => navigate('/brands')} /> : (
        <ul className="dv" data-few={brands.length < 3 || undefined}>
          {brands.map((b) => (
            <li key={b.id}>
              <button type="button" className="dv-brand" onClick={() => navigate(`/marca/${b.user_id}`)}>
                <span aria-hidden>{b.logo_url ? <img src={b.logo_url} alt="" loading="lazy" /> : initialsOf(b.name, 'R')}</span>
                <b>{b.name}</b>{b.category && <small>{b.category}</small>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Los últimos titulares con foto. Abren en el medio que los publica. */
export function NewsStrip() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [news, setNews] = useState<News[] | null>(null);
  const [broken, setBroken] = useState<string[]>([]);
  useEffect(() => {
    let alive = true;
    loadNews().then((l) => { if (alive) setNews(l); }).catch(() => { if (alive) setNews([]); });
    return () => { alive = false; };
  }, []);
  // Primero lo de las dos últimas semanas en el idioma de la persona.
  const own = i18n.language === 'en' ? 'en' : 'es';
  const first = (n: News) => Number(n.lang === own && Date.now() - new Date(n.pubDate).getTime() < 15 * 864e5);
  const shown = (news || []).filter((n) => n.image && !broken.includes(n.link)).sort((a, b) => first(b) - first(a)).slice(0, 8);
  return (
    <>
      <BlockHead title={t('nav_news')} action={t('ap_dv_all')} onAction={() => navigate('/noticias')} />
      {!news ? <div className="dv-wait" /> : shown.length === 0 ? <PhotoTile image="silueta" label={t('ap_dv_news')} onClick={() => navigate('/noticias')} /> : (
        <ul className="dv">
          {shown.map((n) => (
            <li key={n.link}>
              <a className="dv-card" href={n.link} target="_blank" rel="noopener noreferrer">
                <span className="dv-pic"><img src={n.image!} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken((l) => [...l, n.link])} /></span>
                <span className="dv-body"><b>{n.title}</b><small>{n.source}</small></span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
