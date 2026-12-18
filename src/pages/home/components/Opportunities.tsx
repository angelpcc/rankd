import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase, Opportunity } from '@/lib/supabase';
import { isPastEvent } from '@/lib/opportunityDate';
import { MOCK_OPPORTUNITIES } from '@/mocks/data';
import SectionHead from '@/components/base/SectionHead';

const typeConfig: Record<string, { icon: string }> = {
  combate:      { icon: 'ri-boxing-line' },
  contrato:     { icon: 'ri-file-text-line' },
  patrocinio:   { icon: 'ri-hand-coin-line' },
  campamento:   { icon: 'ri-tent-line' },
  sparring:     { icon: 'ri-user-shared-line' },
  entrenamiento:{ icon: 'ri-run-line' },
  scouting:     { icon: 'ri-eye-line' },
};

const typeLabels: Record<string, string> = {
  combate: 'opp_type_combate', contrato: 'opp_type_contrato', patrocinio: 'opp_type_patrocinio',
  campamento: 'opp_type_campamento', sparring: 'opp_type_sparring',
  entrenamiento: 'opp_type_entrenamiento', scouting: 'opp_type_scouting',
};

export default function Opportunities() {
  const [active, setActive] = useState('Todos');
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { t } = useTranslation();

  useEffect(() => {
    const load = async () => {
      try {
        const { data, error } = await supabase
          .from('opportunities').select('*').eq('status', 'open')
          .order('created_at', { ascending: false }).limit(12);
        // Solo eventos futuros (bloque 3); si no hay reales, mock para el landing.
        const future = (data || []).filter((o) => !isPastEvent(o.event_date));
        setOpportunities(error || future.length === 0 ? MOCK_OPPORTUNITIES : future);
        setLoading(false);
      } catch {
        setOpportunities(MOCK_OPPORTUNITIES);
        setLoading(false);
      }
    };
    load();
  }, []);

  const filterKeys = [
    { key: 'Todos', labelKey: 'opp_filter_all' },
    { key: 'combate', labelKey: 'opp_filter_fight' },
    { key: 'contrato', labelKey: 'opp_filter_contract' },
    { key: 'patrocinio', labelKey: 'opp_filter_sponsorship' },
  ];

  const filtered = active === 'Todos' ? opportunities.slice(0, 6) : opportunities.filter((o) => o.type === active).slice(0, 6);

  const formatDate = (d: string | null) => {
    if (!d) return null;
    const date = new Date(d);
    const diffDays = Math.ceil((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
    if (diffDays <= 7) return `${diffDays}d restantes`;
    return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  if (loading) {
    return (
      <section id="opportunities" aria-busy="true" className="rk-viewport-section">
        <div className="rs-wrap rk-home-loading"><span /><span /></div>
      </section>
    );
  }

  return (
    <section id="opportunities" className="rk-viewport-section">
      <div className="rs-wrap">
        <SectionHead eyebrow={t('opp_home_eyebrow')} title={t('opp_headline_1')} highlight={t('opp_headline_2')}
          sub={t('opp_subtext')} action={{ label: t('btn_view_all_opportunities'), onClick: () => navigate('/opportunities') }} />

        <div className="rs-market">
          <div className="rs-market-scene" aria-hidden="true">
            <img src="/images/evento.webp" alt="" loading="lazy" decoding="async" />
            <span className="rs-stripes" />
          </div>
          <div className="min-w-0">
            <div className="rs-sports-filter">
              {filterKeys.map((f) => (
                <button key={f.key} type="button" onClick={() => setActive(f.key)} aria-pressed={active === f.key}>
                  {t(f.labelKey)}
                </button>
              ))}
            </div>
        {opportunities.length === 0 ? (
          <div className="rounded-2xl flex flex-col items-center justify-center py-8 px-6 text-center"
            style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
            <div className="w-14 h-14 flex items-center justify-center rounded-2xl mb-5"
              style={{ background: 'rgba(225,6,0,0.08)', border: '1px solid rgba(225,6,0,0.15)' }}>
              <i className="ri-boxing-line text-2xl text-[#E10600]" />
            </div>
            <h3 className="tracking-tight font-bold text-white text-sm mb-3">{t('opp_home_empty_title')}</h3>
            <p className="text-white/55 text-sm font-inter leading-relaxed max-w-sm mb-8">{t('opp_home_empty_desc')}</p>
            <button onClick={() => navigate('/auth')}
              className="rs-action">
              <i className="ri-add-line" /> {t('opp_home_publish_btn')}
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-white/55 text-sm font-inter">{t('opp_home_no_type')}</p>
          </div>
        ) : (
          <div className="rs-fixtures">
            {filtered.map((opp) => {
              const cfg = typeConfig[opp.type] || typeConfig.combate;
              const label = t(typeLabels[opp.type] || 'opp_type_combate');
              const isUrgent = opp.event_date
                ? Math.ceil((new Date(opp.event_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) <= 7
                : false;

              return (
                <button type="button" key={opp.id} onClick={() => navigate('/opportunities')}>
                  <span className="rs-tagline">
                    <i aria-hidden className={cfg.icon} />{label}
                    {isUrgent && <b>{t('label_urgent')}</b>}
                  </span>
                  <strong>{opp.title}</strong>
                  {opp.description && <span className="line-clamp-2">{opp.description}</span>}
                  <span className="rs-bout-info">
                    {opp.location && <span><i className="ri-map-pin-line" aria-hidden />{opp.location}</span>}
                    {opp.event_date && <span><i className="ri-calendar-line" aria-hidden />{formatDate(opp.event_date)}</span>}
                    {opp.weight_class && <span><i className="ri-scales-line" aria-hidden />{opp.weight_class}</span>}
                  </span>
                  <i className="ri-arrow-right-up-line" aria-hidden />
                </button>
              );
            })}
          </div>
        )}
          </div>
        </div>
      </div>
    </section>
  );
}
