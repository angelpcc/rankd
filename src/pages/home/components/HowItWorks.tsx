import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Reveal from '@/components/base/Reveal';
import TrainingPhoto from '@/design-system/TrainingPhoto';

const PATHS = [
  {
    role: 'fighter',
    titleKey: 'how_role_fighter_title',
    descKey: 'how_role_fighter_desc',
  },
  {
    role: 'org',
    titleKey: 'how_role_org_title',
    descKey: 'how_role_org_desc',
  },
  {
    role: 'brand',
    titleKey: 'how_role_brand_title',
    descKey: 'how_role_brand_desc',
  },
  {
    role: 'public',
    titleKey: 'how_role_public_title',
    descKey: 'how_role_public_desc',
  },
];

export default function HowItWorks() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <section id="how-it-works" className="rk-viewport-section">
      <div className="rs-wrap rs-paths">
        <Reveal className="rs-ringside-shot">
          <TrainingPhoto subject="saco" sizes="(max-width: 760px) 100vw, 46vw" />
          <span className="rs-stripes" aria-hidden />
        </Reveal>
        <div>
          <p className="rs-kicker">{t('how_eyebrow')}</p>
          <h2 className="rs-title">{t('how_headline_1')} <em>{t('how_headline_2')}</em></h2>
          <p className="rs-intro">{t('how_subtext')}</p>
          {PATHS.map((path, i) => (
            <details key={path.role} name="rankd-path" open={i === 0}>
              <summary>
                <span aria-hidden>{String(i + 1).padStart(2, '0')}</span>
                {t(path.titleKey)}
                <i className="ri-add-line" aria-hidden />
              </summary>
              <div>
                <p>{t(path.descKey)}</p>
                <button className="rs-link" type="button" onClick={() => navigate(`/como-funciona?role=${path.role}`)}>
                  {t('how_role_see_path')} <i className="ri-arrow-right-line" aria-hidden />
                </button>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
