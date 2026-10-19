import { DirectoryHeader } from '@/design-system';
import ReadFailure from '@/design-system/components/ReadFailure';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase, Opportunity, Profile } from '@/lib/supabase';
import { isPastEvent, calendarDaysUntil } from '@/lib/opportunityDate';
import { useAuth } from '@/hooks/useAuth';
import { useSEO } from '@/hooks/useSEO';
import Navbar from '@/pages/home/components/Navbar';
import Footer from '@/pages/home/components/Footer';
import OpportunityCard from './components/OpportunityCard';
import OpportunitiesFilters from './components/OpportunitiesFilters';
import ApplyModal from './components/ApplyModal';
import FeaturedOpportunity from './components/FeaturedOpportunity';
import { isSponsorshipType } from './lib/opportunityTypes';

function daysUntil(d?: string | null): number | null {
  if (!d) return null;
  return calendarDaysUntil(d);
}

export default function OpportunitiesPage() {
  useSEO({
    title: 'Oportunidades de Combate | RANKD',
    description: 'Combates, sparrings, contratos y patrocinios para peleadores. Postúlate a oportunidades reales de promotoras y marcas del deporte de contacto.',
  });

  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, profile } = useAuth();
  const [opportunities, setOpportunities] = useState<(Opportunity & { publisher?: Profile })[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

  const [filterType, setFilterType] = useState('');
  const [filterDiscipline, setFilterDiscipline] = useState('');
  const [filterWeight, setFilterWeight] = useState('');
  const [filterLocation, setFilterLocation] = useState('');
  const [search, setSearch] = useState('');

  const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    let alive = true;
    setLoading(true); setLoadError(false);
    const load = async () => {
      try {
      const { data, error } = await supabase
        .from('opportunities')
        .select('*, publisher:profiles(id, full_name, avatar_url, user_type, location)')
        .eq('status', 'open')
        .order('created_at', { ascending: false });
      if (error) throw error;
      if (!alive) return;
      setOpportunities((data as (Opportunity & { publisher?: Profile })[]) || []);
      setLoading(false);
      } catch { if (alive) { setLoadError(true); setOpportunities([]); } }
      finally { if (alive) setLoading(false); }
    };
    void load();
    return () => { alive = false; };
  }, [retry]);

  useEffect(() => {
    if (!user) return;
    const loadApplied = async () => {
      const { data } = await supabase
        .from('applications')
        .select('opportunity_id')
        .eq('fighter_profile_id', user.id);
      if (data) setAppliedIds(new Set(data.map((a) => a.opportunity_id)));
    };
    loadApplied();
  }, [user]);

  const filtered = opportunities.filter((o) => {
    // Ocultar oportunidades cuyo evento ya pasó (bloque 3).
    if (isPastEvent(o.event_date)) return false;
    if (filterType && o.type !== filterType) return false;
    if (filterDiscipline && o.discipline !== filterDiscipline) return false;
    if (filterWeight && o.weight_class !== filterWeight) return false;
    if (filterLocation && !o.location?.toLowerCase().includes(filterLocation.toLowerCase())) return false;
    if (search && !o.title.toLowerCase().includes(search.toLowerCase()) && !o.description?.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const handleApply = async (message: string) => {
    if (!user || !selectedOpp) return;
    const { error } = await supabase.from('applications').insert({
      opportunity_id: selectedOpp.id,
      fighter_profile_id: user.id,
      message: message.trim() || null,
    });
    if (error) {
      showToast(t('opp_toast_error'), 'error');
    } else {
      setAppliedIds((prev) => new Set([...prev, selectedOpp.id]));
      showToast(t('opp_toast_sent'));
    }
    setSelectedOpp(null);
  };

  const typeLabels: Record<string, string> = {
    combate: t('opp_type_combate'), contrato: t('opp_type_contrato'), patrocinio: t('opp_type_patrocinio'),
    sparring: t('opp_type_sparring'), campamento: t('opp_type_campamento'), entrenamiento: t('opp_type_entrenamiento'), scouting: t('opp_type_scouting'),
  };

  // "Sin resultados" y "todavía no hay nada publicado" son cosas distintas
  // y merecen mensajes distintos.
  const hasFilters = !!(filterType || filterDiscipline || filterWeight || filterLocation || search);

  // ── Destacada + agrupación por urgencia (B.2: nada de lista cronológica plana) ──
  // Solo en la vista por defecto (sin filtros/búsqueda). Con filtros, grid plano.
  const dated = [...filtered]
    .filter((o) => o.event_date && (daysUntil(o.event_date) ?? -1) >= 0)
    .sort((a, b) => (a.event_date || '').localeCompare(b.event_date || ''));
  const featured = !hasFilters && dated.length > 0 ? dated[0] : null;
  const rest = featured ? filtered.filter((o) => o.id !== featured.id) : filtered;
  const grouped = !hasFilters && dated.length >= 5;

  const GROUPS: { key: string; labelKey: string; test: (n: number | null) => boolean }[] = [
    { key: 'week', labelKey: 'opp_grp_week', test: (n) => n !== null && n >= 0 && n <= 7 },
    { key: 'month', labelKey: 'opp_grp_month', test: (n) => n !== null && n > 7 && n <= 31 },
    { key: 'later', labelKey: 'opp_grp_later', test: (n) => n !== null && n > 31 },
    { key: 'nodate', labelKey: 'opp_grp_nodate', test: (n) => n === null },
  ];
  const restSorted = [...rest].sort((a, b) => {
    const na = daysUntil(a.event_date), nb = daysUntil(b.event_date);
    if (na === null && nb === null) return 0;
    if (na === null) return 1;
    if (nb === null) return -1;
    return na - nb;
  });
  const groups = GROUPS
    .map((g) => ({ ...g, items: restSorted.filter((o) => g.test(daysUntil(o.event_date))) }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="min-h-screen bg-[#070707]">
      <Navbar />

      <DirectoryHeader eyebrow={t('opp_eyebrow')} title={t('opp_page_title')} description={t('opp_page_desc')} image="/images/correr-2.webp">
          <div className="flex items-center gap-3 flex-wrap">
              {profile && profile.user_type !== 'fighter' && (
                <button onClick={() => navigate('/dashboard')} className="rk-btn rk-btn-primary">
                  <i className="ri-add-line"></i> {t('opp_page_publish')}
                </button>
              )}
              {!user && (
                <button onClick={() => navigate('/auth')} className="rk-btn rk-btn-primary">
                  <i className="ri-login-box-line"></i>
                  <span className="hidden sm:inline">{t('opp_page_join')}</span>
                  <span className="sm:hidden">{t('opp_page_join_short')}</span>
                </button>
              )}
          </div>
          {/* Tipos: cada uno es un filtro. Solo los que tienen algo, y "Todas". */}
          <div role="group" aria-label={t('opp_type_all')} className="flex gap-2 mt-7 overflow-x-auto rk-noscroll-x -mx-4 px-4 sm:mx-0 sm:px-0">
            {[{ id: '', label: t('opp_type_all'), n: loading || loadError ? null : opportunities.length },
              ...(['combate', 'sparring', 'contrato', 'patrocinio', 'campamento', 'entrenamiento', 'scouting'] as const)
                .map((tt) => ({ id: tt, label: typeLabels[tt], n: opportunities.filter((o) => o.type === tt).length }))
                .filter((x) => x.n > 0)].map((x) => {
              const on = filterType === x.id;
              return (
                <button key={x.id || 'todas'} aria-pressed={on} onClick={() => setFilterType(x.id)}
                  className="rk-press flex-shrink-0 inline-flex items-center gap-2 rounded-xl px-3.5 cursor-pointer transition-colors"
                  style={{ minHeight: 42, background: on ? 'rgba(225,6,0,0.14)' : 'rgba(255,255,255,0.04)', border: `1px solid ${on ? 'rgba(225,6,0,0.45)' : 'var(--line-2)'}`, color: on ? '#fff' : 'var(--t-2)' }}>
                  <span className="text-sm font-semibold first-letter:uppercase">{x.label}</span>
                  <span className="text-xs font-bold rounded-md px-1.5 py-0.5" style={{ background: on ? 'rgba(225,6,0,0.3)' : 'rgba(255,255,255,0.07)', color: on ? '#fff' : 'var(--t-3)' }}>{x.n ?? '—'}</span>
                </button>
              );
            })}
          </div>
      </DirectoryHeader>

      <main id="main-content" className="max-w-6xl mx-auto px-4 sm:px-4 md:px-6 py-6 sm:py-8">
        {/* Search + Filters */}
        <div className="mb-6">
          <div className="relative mb-4">
            <i className="ri-search-line absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 text-sm"></i>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('opp_page_search_placeholder')} aria-label={t('opp_page_search_placeholder')}
              className="w-full bg-white/[0.03] border border-white/10 text-white text-sm rounded-xl pl-10 pr-4 py-3 focus:outline-none focus:border-red-400"
            />
          </div>
          <OpportunitiesFilters
            filterType={filterType} setFilterType={setFilterType}
            filterDiscipline={filterDiscipline} setFilterDiscipline={setFilterDiscipline}
            filterWeight={filterWeight} setFilterWeight={setFilterWeight}
            filterLocation={filterLocation} setFilterLocation={setFilterLocation}
          />
        </div>

        {/* Results count */}
        <div className="flex items-center justify-between mb-5">
          <p className="text-sm text-zinc-300 font-medium">
            {loading ? t('opp_page_loading') : loadError ? t('rf_read_error') : `${filtered.length} ${filtered.length !== 1 ? t('opp_page_count_plural') : t('opp_page_count')}`}
          </p>
          {hasFilters && (
            <button
              onClick={() => { setFilterType(''); setFilterDiscipline(''); setFilterWeight(''); setFilterLocation(''); setSearch(''); }}
              className="text-xs text-red-500 hover:text-red-400 cursor-pointer flex items-center gap-1 font-medium"
            >
              <i className="ri-close-line"></i> {t('opp_page_clear')}
            </button>
          )}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="bg-white/[0.02] border border-white/[0.07] rounded-2xl p-5 space-y-3">
                <div className="h-5 w-24 rounded-full opp-skeleton" />
                <div className="h-5 w-full rounded opp-skeleton" />
                <div className="h-5 w-3/5 rounded opp-skeleton" />
                <div className="h-3 w-full rounded opp-skeleton mt-4" />
                <div className="h-3 w-4/5 rounded opp-skeleton" />
                <div className="h-10 w-full rounded-xl opp-skeleton mt-5" />
              </div>
            ))}
          </div>
        ) : loadError ? <ReadFailure onRetry={() => setRetry(n => n + 1)} /> : filtered.length === 0 ? (
          <div className="text-center py-20 rk-card" style={{ transform: 'none' }}>
            <div className="w-16 h-16 flex items-center justify-center mx-auto mb-4 rounded-2xl bg-white/[0.04] border border-white/[0.08]">
              <i className={`text-3xl text-zinc-500 ${hasFilters ? 'ri-search-eye-line' : 'ri-megaphone-line'}`}></i>
            </div>
            {hasFilters ? (
              <>
                <p className="text-zinc-200 text-base font-semibold">{t('opp_page_empty_title')}</p>
                <p className="text-zinc-500 text-sm mt-1">{t('opp_page_empty_desc')}</p>
                <button
                  onClick={() => { setFilterType(''); setFilterDiscipline(''); setFilterWeight(''); setFilterLocation(''); setSearch(''); }}
                  className="mt-5 text-sm font-bold text-red-400 hover:text-red-300 cursor-pointer"
                >
                  {t('opp_see_all')}
                </button>
              </>
            ) : (
              <>
                <p className="text-zinc-200 text-base font-semibold">{t('opp_none_title')}</p>
                <p className="text-zinc-500 text-sm mt-1.5 max-w-sm mx-auto leading-relaxed">
                  {t('opp_none_desc')}
                </p>
                {profile && profile.user_type !== 'fighter' ? (
                  <button onClick={() => navigate('/dashboard')} className="rk-btn rk-btn-primary mt-6" style={{ fontSize: '0.85rem', padding: '0.75rem 1.6rem' }}>
                    {t('opp_publish_first')}
                  </button>
                ) : (
                  <button onClick={() => navigate('/fighters')} className="mt-5 text-sm font-bold text-red-400 hover:text-red-300 cursor-pointer">
                    {t('opp_explore_dir')}
                  </button>
                )}
              </>
            )}
          </div>
        ) : (
          (() => {
            const renderCard = (opp: Opportunity & { publisher?: Profile }) => {
              const isSponsorship = isSponsorshipType(opp.type);
              const canApplyToThis = !!user && profile?.user_type === 'fighter' && !isSponsorship;
              const onApply = () => {
                if (!user) { navigate('/auth'); return; }
                if (isSponsorship && profile?.user_type === 'fighter') return;
                setSelectedOpp(opp);
              };
              return (
                <OpportunityCard
                  key={opp.id}
                  opportunity={opp}
                  publisher={opp.publisher}
                  isApplied={appliedIds.has(opp.id)}
                  canApply={canApplyToThis}
                  userType={profile?.user_type ?? null}
                  onApply={onApply}
                />
              );
            };
            return (
              <>
                {/* Destacada: la de fecha más próxima */}
                {featured && (() => {
                  const isSp = isSponsorshipType(featured.type);
                  return (
                    <FeaturedOpportunity
                      opportunity={featured}
                      publisher={(featured as Opportunity & { publisher?: Profile }).publisher}
                      isApplied={appliedIds.has(featured.id)}
                      canApply={!!user && profile?.user_type === 'fighter' && !isSp}
                      onApply={() => {
                        if (!user) { navigate('/auth'); return; }
                        if (isSp && profile?.user_type === 'fighter') return;
                        setSelectedOpp(featured);
                      }}
                    />
                  );
                })()}

                {grouped ? (
                  <div className="space-y-8">
                    {groups.map((g) => (
                      <div key={g.key}>
                        <div className="flex items-center gap-3 mb-3">
                          <h3 className="text-sm font-bold text-white uppercase tracking-wider">{t(g.labelKey)}</h3>
                          <span className="text-xs text-zinc-500">{g.items.length}</span>
                          <span className="flex-1 h-px bg-white/[0.07]" />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                          {g.items.map((opp) => renderCard(opp as Opportunity & { publisher?: Profile }))}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                    {rest.map((opp) => renderCard(opp as Opportunity & { publisher?: Profile }))}
                  </div>
                )}
              </>
            );
          })()
        )}
      </main>

      {selectedOpp && (
        <ApplyModal
          opportunity={selectedOpp}
          onClose={() => setSelectedOpp(null)}
          onSubmit={handleApply}
        />
      )}

      {toast && (
        <div className={`fixed bottom-6 right-6 z-50 text-white text-sm px-5 py-3 rounded-xl flex items-center gap-2 ${toast.type === 'error' ? 'bg-red-600' : 'bg-green-600'}`}>
          <i className={toast.type === 'error' ? 'ri-error-warning-line' : 'ri-check-line'}></i>
          {toast.msg}
        </div>
      )}

      <style>{`
        .opp-skeleton {
          background: linear-gradient(90deg, rgba(255,255,255,0.035) 25%, rgba(255,255,255,0.07) 50%, rgba(255,255,255,0.035) 75%);
          background-size: 200% 100%;
          animation: rankd-shimmer 1.6s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) { .opp-skeleton { animation: none; } }
      `}</style>

      <Footer />
    </div>
  );
}