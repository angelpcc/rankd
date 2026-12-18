import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
const BENEFITS = [
  { icon: 'ri-boxing-line', href: '/esquina', t: 'ben_corner_t', d: 'ben_corner_summary' },
  { icon: 'ri-links-line', href: '/opportunities', t: 'ben_connect_t', d: 'ben_connect_d' },
  { icon: 'ri-calendar-event-line', href: '/eventos', t: 'ben_events_t', d: 'ben_events_d' },
  { icon: 'ri-store-2-line', href: '/brands', t: 'ben_brands_t', d: 'ben_brands_d' },
  { icon: 'ri-newspaper-line', href: '/noticias', t: 'ben_news_t', d: 'ben_news_d' },
];

export default function Benefits() {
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
    <section id="benefits" ref={sectionRef} className="rk-viewport-section">
      <div className="rs-wrap rs-destinations reveal">
        {BENEFITS.map((b, i) => (
          <a key={b.t} href={b.href} onClick={(e) => { e.preventDefault(); navigate(b.href); }}
            className={i === 0 ? 'rs-corner-story' : 'rs-route'}>
            {i === 0 ? (
              <>
                <img loading="lazy" decoding="async" src="/images/correr-2.webp" alt={t('ben_corner_alt')} width={542} height={900} />
                <span className="rs-stripes" aria-hidden />
                <span className="rs-kicker">{t('ben_eyebrow')}</span>
                <h2 className="rs-title">{t(b.t)}</h2>
                <p>{t(b.d)}</p>
                <span className="rs-action">{t('ben_explore')} <i className="ri-arrow-right-up-line" aria-hidden /></span>
              </>
            ) : (
              <>
                <i className={b.icon} aria-hidden />
                <div>
                  <h3>{t(b.t)}</h3>
                  <p>{t(b.d)}</p>
                </div>
                <i className="ri-arrow-right-up-line" aria-hidden />
              </>
            )}
          </a>
        ))}
      </div>
    </section>
  );
}
