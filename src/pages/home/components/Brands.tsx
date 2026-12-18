import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useBrands } from '@/hooks/useBrands';
import SectionHead from '@/components/base/SectionHead';

export default function BrandsSection() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { brands, loading } = useBrands();

  const hasBrands = brands.length > 0;
  const displayBrands = brands.slice(0, 4);

  const features = [
    { icon: 'ri-store-2-line', labelKey: 'brands_feature1_label', descKey: 'brands_feature1_desc' },
    { icon: 'ri-user-star-line', labelKey: 'brands_feature2_label', descKey: 'brands_feature2_desc' },
    { icon: 'ri-links-line', labelKey: 'brands_feature3_label', descKey: 'brands_feature3_desc' },
  ];

  return (
    <section id="brands" className="rk-viewport-section">
      <div className="rs-wrap">
        <SectionHead eyebrow={t('brands_eyebrow')} title={t('brands_headline_1')} highlight={t('brands_headline_2')}
          action={{ label: t('brands_all_brands'), onClick: () => navigate('/brands') }} />

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-[#E10600] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : hasBrands ? (
          <div className="rs-labels">
            {displayBrands.map((brand) => {
              const initials = brand.name.split(' ').map((w: string) => w[0]).join('').slice(0, 2).toUpperCase();
              return (
                <article key={brand.id}>
                  {brand.logo_url ? (
                    <img loading="lazy" src={brand.logo_url} alt={brand.name} width="68" height="68" />
                  ) : <span className="rs-initials">{initials}</span>}
                  <div>
                    {brand.category && <span>{brand.category}</span>}
                    <h3>{brand.name}</h3>
                    <p className="line-clamp-2">{brand.description}</p>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="rs-intro">{t('brands_coming_soon_home')}</p>
        )}
        <div className="rs-brand-options">
          {features.map(item => (
            <div key={item.labelKey}>
              <i className={item.icon} aria-hidden />
              <div><h4>{t(item.labelKey)}</h4><p>{t(item.descKey)}</p></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
