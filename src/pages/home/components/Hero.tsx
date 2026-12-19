import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useEffect, useRef, useState } from 'react';

const HERO_IMG = '/images/silueta.webp';

export default function Hero() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const disciplines = ['disc_boxing', 'disc_mma', 'disc_kickboxing', 'disc_muay_thai', 'hero_grappling', 'hero_k1'];
  const bgRef = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setLoaded(true), 60);
    return () => clearTimeout(id);
  }, []);

  // Parallax suave del fondo
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const el = bgRef.current;
        if (!el) return;
        const y = window.scrollY;
        if (y > window.innerHeight) return;
        el.style.transform = `translate3d(0, ${y * 0.26}px, 0) scale(${1.06 + y * 0.0001})`;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(frame); };
  }, []);

  return (
    <section id="home" className={`rk-poster${loaded ? ' is-ready' : ''}`}>
      <div className="rk-poster-stage">
        <div className="rk-poster-photo" ref={bgRef}>
          <img src={HERO_IMG} width={800} height={533} fetchPriority="high" alt={t('hero_photo_alt')} />
          <span className="rs-stripes" aria-hidden />
        </div>

        <div className="rk-poster-body rs-wrap">
          <div className="rs-kicker">{t('hero_eyebrow')}</div>
          <h1 className="rs-title">
            {t('hero_headline_1')}<br />
            {t('hero_headline_2')} <em>{t('hero_headline_3')}</em>
          </h1>
          <p>{t('hero_subtext')}</p>
          <div className="rk-poster-cta">
            <button type="button" className="rs-action" onClick={() => navigate('/auth')}>
              {t('btn_create_free')} <i className="ri-arrow-right-line" aria-hidden />
            </button>
            <button type="button" className="rs-link" onClick={() => document.querySelector('#how-it-works')?.scrollIntoView({ behavior: 'smooth' })}>
              {t('nav_how_it_works')} <i className="ri-arrow-down-line" aria-hidden />
            </button>
          </div>
          <div className="rk-poster-note">
            <i className="ri-check-line" aria-hidden /> {t('hero_free_no_fees')}
          </div>
        </div>
      </div>
      <ul className="rk-poster-sports rs-wrap">
        {disciplines.map(key => <li key={key}>{t(key)}</li>)}
      </ul>
      <div className="rk-poster-paths rs-wrap">
        {[
          { title: t('nav_directory'), desc: t('hero_card_fighter_desc'), n: '01' },
          { title: t('nav_promoters'), desc: t('hero_card_org_desc'), n: '02' },
          { title: t('nav_brands'), desc: t('hero_card_brand_desc'), n: '03' },
        ].map(({ title, desc, n }) => (
          <button type="button" key={n} onClick={() => navigate('/auth')}>
            <span aria-hidden>{n}</span>
            <span><strong>{title}</strong>{desc}</span>
            <i className="ri-arrow-right-up-line" aria-hidden />
          </button>
        ))}
      </div>
    </section>
  );
}
