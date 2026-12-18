import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import TrainingPhoto from '@/design-system/TrainingPhoto';

export default function Partners() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) e.target.querySelectorAll('.reveal').forEach((el) => el.classList.add('visible')); }),
      { threshold: 0.08 }
    );
    if (sectionRef.current) obs.observe(sectionRef.current);
    return () => obs.disconnect();
  }, []);

  return (
    <section id="join" ref={sectionRef} className="rs-curtain">
      <TrainingPhoto subject="vendas" sizes="(max-width: 700px) 100vw, 65vw" />
      <span className="rs-stripes" aria-hidden />
      <div className="rs-wrap reveal">
        <p className="rs-kicker">{t('partners_cta_eyebrow')}</p>
        <h2 className="rs-title">{t('partners_cta_headline_1')}</h2>
        <p className="rs-intro">{t('partners_cta_desc')}</p>
        <button type="button" className="rs-action" onClick={() => navigate('/auth')}>
          {t('partners_cta_btn')} <i aria-hidden className="ri-arrow-right-line" />
        </button>
        <span>{t('partners_cta_note')}</span>
      </div>
    </section>
  );
}
