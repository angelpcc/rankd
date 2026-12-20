import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSEO } from '@/hooks/useSEO';
import SEOContent from '@/components/SEOContent';
import PublicPage from '@/components/app/PublicPage';
import AppTour from '@/components/app/AppTour';
import RolePaths from '@/components/app/RolePaths';

const ASKED = ['cost', 'compete', 'offers', 'data'];

/** La portada: qué es, cómo se ve por dentro, para quién y las dudas de siempre. */
export default function HomePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  useSEO({
    title: 'RANKD — La plataforma para peleadores, promotoras y marcas de deportes de combate',
    description: 'RANKD conecta peleadores de boxeo, MMA y kickboxing con promotoras, managers y marcas en España y Latinoamérica. Gratis. Sin comisiones. Sin intermediarios.',
    canonical: 'https://rankd-black.vercel.app/',
    ogImage: 'https://oqsobiykaaqelgfjgsor.supabase.co/storage/v1/object/public/images/0b31c269-e57b-4544-9db5-89b290862f50.png',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: 'RANKD — La plataforma para peleadores, promotoras y marcas',
      description: 'RANKD conecta peleadores con promotoras y marcas de deportes de combate.',
      url: 'https://rankd-black.vercel.app/',
      breadcrumb: { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Inicio', item: 'https://rankd-black.vercel.app/' }] },
    },
  });
  const join = () => navigate('/auth?register=1');

  return (
    <PublicPage wide>
      {/* Texto para los buscadores: no se ve. */}
      <SEOContent />
      <section className="ho-hero">
        <img src="/images/silueta.webp" width={800} height={533} fetchPriority="high" alt={t('hero_photo_alt')} />
        <div>
          <h1>{t('ap_ho_title')}</h1>
          <p>{t('ap_ho_sub')}</p>
          <button type="button" className="rk-cta" onClick={join}>{t('btn_create_free')}</button>
          <small>{t('hero_free_no_fees')}</small>
        </div>
      </section>

      <section className="ho-block">
        <h2>{t('ap_ho_tour')}</h2>
        <AppTour />
      </section>

      <section className="ho-block ho-narrow">
        <h2>{t('ap_ho_who')}</h2>
        <RolePaths />
      </section>

      <section className="ho-block ho-narrow">
        <h2>{t('ap_ho_asked')}</h2>
        <div className="ho-faq">
          {ASKED.map((k) => <details key={k} className="ap-fold" name="faq"><summary>{t(`ap_fq_${k}`)}</summary><p>{t(`ap_fq_${k}d`)}</p></details>)}
        </div>
        <button type="button" className="rk-cta w-full mt-8" onClick={join}>{t('btn_create_free')}</button>
      </section>
    </PublicPage>
  );
}
