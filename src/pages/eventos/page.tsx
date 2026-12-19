import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase, OrgEvent, Profile } from '@/lib/supabase';
import { useSEO } from '@/hooks/useSEO';
import { useAuth } from '@/hooks/useAuth';
import Navbar from '@/pages/home/components/Navbar';
import Footer from '@/pages/home/components/Footer';
import Reveal from '@/components/base/Reveal';
import StateBlock from '@/components/base/StateBlock';

interface EventWithOrg extends OrgEvent {
  org?: Pick<Profile, 'id' | 'full_name' | 'avatar_url' | 'user_type' | 'verified'> | null;
  hasTickets?: boolean;
}

type TimeFilter = 'upcoming' | 'past' | 'all';

function dateBadge(d: string | null, locale: string): { label: string; badgeKey: string; cls: string; days: number } | null {
  if (!d) return null;
  const date = new Date(d + 'T12:00:00');
  const now = new Date();
  const diffDays = Math.ceil((date.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  const label = date.toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' });
  if (diffDays < 0) return { label, badgeKey: 'evp_badge_finished', cls: 'text-zinc-500 bg-white/[0.04] border-white/10', days: diffDays };
  if (diffDays === 0) return { label, badgeKey: 'evp_badge_today', cls: 'text-red-400 bg-red-500/12 border-red-500/30', days: diffDays };
  if (diffDays <= 7) return { label, badgeKey: 'evp_badge_week', cls: 'text-red-400 bg-red-500/12 border-red-500/30', days: diffDays };
  if (diffDays <= 30) return { label, badgeKey: 'evp_badge_month', cls: 'text-orange-400 bg-orange-500/12 border-orange-500/30', days: diffDays };
  return { label, badgeKey: 'evp_badge_upcoming', cls: 'text-emerald-400 bg-emerald-500/12 border-emerald-500/30', days: diffDays };
}

/** Cuenta atrás en palabras: devuelve clave i18n + número para interpolar. */
function countdown(days: number): { key: string; n: number } {
  if (days === 0) return { key: 'evp_cd_today', n: 0 };
  if (days === 1) return { key: 'evp_cd_tomorrow', n: 1 };
  if (days <= 7) return { key: 'evp_cd_days', n: days };
  if (days <= 14) return { key: 'evp_cd_next_week', n: 0 };
  return { key: 'evp_cd_weeks', n: Math.round(days / 7) };
}

/** La ciudad suele venir como "Sala X, Madrid": nos quedamos con lo último. */
function cityOf(location: string | null): string | null {
  if (!location) return null;
  const parts = location.split(',').map((s) => s.trim()).filter(Boolean);
  return parts[parts.length - 1] || null;
}

function Skeletons() {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="bg-[#0c0c0c] border border-white/[0.08] rounded-2xl overflow-hidden">
          <div className="aspect-[16/10] rk-skeleton" />
          <div className="p-4 space-y-2.5">
            <div className="h-5 w-4/5 rounded rk-skeleton" />
            <div className="h-3 w-1/2 rounded rk-skeleton" />
            <div className="h-3 w-1/3 rounded rk-skeleton" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function EventosPage() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  useSEO({
    title: 'Eventos y veladas de combate | RANKD',
    description: 'Galas de boxeo, veladas de MMA, kickboxing y muay thai. Descubre los próximos eventos de deportes de combate y consigue tus entradas en RANKD.',
  });

  const navigate = useNavigate();
  const { profile } = useAuth();
  const [events, setEvents] = useState<EventWithOrg[]>([]);
  const [loading, setLoading] = useState(true);
  // Fallo de red ≠ cartelera vacía (ver directorio de peleadores).
  const [loadError, setLoadError] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [filter, setFilter] = useState<TimeFilter>('upcoming');
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('all');

  // Solo la promotora tiene sección de eventos en su panel: al gimnasio se le
  // invitaba a "publicar sus eventos" y el botón llevaba a un panel sin ella.
  const canPublish = profile?.user_type === 'promoter';

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setLoadError(false);
      const { data: evsRaw, error: evErr } = await supabase
        .from('organization_events')
        .select('*')
        .order('event_date', { ascending: true });
      if (evErr) { setLoadError(true); setLoading(false); return; }

      // Los borradores no salen en la cartelera pública. Se filtra en cliente
      // para no romper si la columna `status` aún no existe (degradación).
      const evs = (evsRaw || []).filter((e) => e.status !== 'draft');

      if (evs.length === 0) { setEvents([]); setLoading(false); return; }

      const orgIds = Array.from(new Set(evs.map((e) => e.org_profile_id).filter(Boolean)));
      const [{ data: profiles }, { data: tickets }] = await Promise.all([
        supabase.from('profiles').select('id, full_name, avatar_url, user_type, verified').in('id', orgIds),
        // Solo para marcar qué eventos tienen entradas: no hace falta traerlas enteras.
        supabase.from('event_tickets').select('event_id').eq('is_active', true),
      ]);
      const pmap = new Map((profiles || []).map((p) => [p.id, p]));
      const withTickets = new Set((tickets || []).map((t) => t.event_id));

      setEvents(evs.map((e) => ({
        ...e,
        org: pmap.get(e.org_profile_id) || null,
        hasTickets: withTickets.has(e.id),
      })));
      setLoading(false);
    };
    load();
  }, [reloadKey]);

  const { upcoming, past } = useMemo(() => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const up: EventWithOrg[] = [];
    const pa: EventWithOrg[] = [];
    events.forEach((e) => {
      const d = e.event_date ? new Date(e.event_date + 'T12:00:00') : null;
      if (!d || d >= today) up.push(e); else pa.push(e);
    });
    pa.reverse(); // pasados: más reciente primero
    return { upcoming: up, past: pa };
  }, [events]);

  const cities = useMemo(() => {
    const set = new Set<string>();
    events.forEach((e) => { const c = cityOf(e.location); if (c) set.add(c); });
    return [...set].sort((a, b) => a.localeCompare(b, 'es'));
  }, [events]);

  const shown = useMemo(() => {
    // `base` se calcula DENTRO del memo. Fuera, el caso "todos" creaba un array
    // nuevo en cada render y, al ser dependencia, el memo se recalculaba
    // siempre: justo en la pestaña con más eventos, que es donde hacía falta.
    const base = filter === 'upcoming' ? upcoming : filter === 'past' ? past : [...upcoming, ...past];
    const q = query.trim().toLowerCase();
    return base.filter((e) => {
      if (city !== 'all' && cityOf(e.location) !== city) return false;
      if (!q) return true;
      return (e.title || '').toLowerCase().includes(q)
        || (e.location || '').toLowerCase().includes(q)
        || (e.org?.full_name || '').toLowerCase().includes(q);
    });
  }, [filter, upcoming, past, query, city]);

  // El más próximo con fecha: se destaca arriba cuando estás en "Próximos".
  const next = filter === 'upcoming' && !query && city === 'all'
    ? upcoming.find((e) => !!e.event_date)
    : undefined;
  const nextBadge = next ? dateBadge(next.event_date, locale) : null;
  const grid = next ? shown.filter((e) => e.id !== next.id) : shown;

  const isFiltering = !!query.trim() || city !== 'all';

  return (
    <div className="min-h-screen bg-[#070707]">
      <Navbar />

      {/* Hero */}
      <div className="relative overflow-hidden rk-grid-bg" style={{ background: '#050505', paddingTop: 'calc(60px + env(safe-area-inset-top,0px))' }}>
        {/* Foto de fondo (Unsplash, licencia libre, uso comercial) + oscurecido para legibilidad */}
        <img src="/images/evento.webp" alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover pointer-events-none" style={{ opacity: 0.2 }} />
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(180deg, rgba(5,5,5,0.82) 0%, rgba(5,5,5,0.58) 45%, rgba(5,5,5,0.96) 100%)' }} />
        <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 74% 40%, rgba(225,6,0,0.16) 0%, transparent 56%)' }} />
        <div className="rk-topline" />
        <span aria-hidden="true" className="pointer-events-none select-none absolute -right-6 bottom-0 hidden md:block" style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 'clamp(120px,16vw,240px)', lineHeight: 0.7, color: 'transparent', WebkitTextStroke: '1px rgba(255,255,255,0.04)' }}>FIGHT</span>
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 md:px-10 py-14 md:py-20">
          <div className="flex items-center gap-3 mb-4">
            <span className="rk-index">{t('evp_index')}</span>
            <span style={{ flex: '0 0 34px', height: 1, background: 'rgba(255,255,255,0.16)' }} />
            <span className="rk-eyebrow">{t('evp_eyebrow')}</span>
          </div>
          <h1 className="rk-head-title" style={{ fontSize: 'clamp(32px, 4.4vw, 52px)', maxWidth: 'none' }}>
            {t('evp_title')} <span style={{ color: 'var(--accent)' }}>{t('evp_title_2')}</span>
          </h1>
          <div style={{ height: 14 }} />
          <p className="rk-body max-w-xl" style={{ margin: 0 }}>
            {t('evp_hero_sub')}
          </p>
          {!loading && events.length > 0 && (
            <div className="flex items-center gap-x-5 gap-y-2 mt-6 flex-wrap text-xs" style={{ fontFamily: "'Barlow Condensed', sans-serif", letterSpacing: 1 }}>
              <span className="text-zinc-400"><span className="text-white font-bold">{upcoming.length}</span> {t('evp_stat_upcoming')}</span>
              <span className="text-zinc-700">|</span>
              <span className="text-zinc-400"><span className="text-white font-bold">{cities.length}</span> {cities.length === 1 ? t('evp_city') : t('evp_cities')}</span>
              {events.some((e) => e.hasTickets) && (
                <>
                  <span className="text-zinc-700">|</span>
                  <span className="text-zinc-400"><span className="text-white font-bold">{events.filter((e) => e.hasTickets).length}</span> {t('evp_stat_tickets')}</span>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-10 py-8">
        {/* Filtros + búsqueda */}
        <div className="flex flex-col lg:flex-row gap-3 mb-6">
          <div className="flex gap-2 overflow-x-auto rk-noscroll">
            {([['upcoming', t('evp_filter_upcoming'), upcoming.length], ['past', t('evp_filter_past'), past.length], ['all', t('evp_filter_all'), events.length]] as const).map(([val, label, count]) => (
              <button key={val} onClick={() => setFilter(val)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all cursor-pointer border ${filter === val ? 'bg-red-600 border-red-600 text-white' : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-white hover:border-white/25'}`}>
                {label}<span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${filter === val ? 'bg-white/20' : 'bg-white/[0.06] text-zinc-500'}`}>{count}</span>
              </button>
            ))}
          </div>

          <div className="flex gap-2 flex-1 lg:justify-end">
            {cities.length > 1 && (
              <select value={city} onChange={(e) => setCity(e.target.value)} aria-label={t('evp_aria_city')}
                className="bg-white/[0.04] border border-white/10 text-white text-sm rounded-xl px-3.5 py-2.5 focus:outline-none focus:border-red-500 cursor-pointer transition-colors">
                <option value="all">{t('evp_all_cities')}</option>
                {cities.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            )}
            <div className="relative flex-1 lg:flex-none lg:w-64">
              <i className="ri-search-line absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500 text-sm"></i>
              <input value={query} onChange={(e) => setQuery(e.target.value)}
                placeholder={t('evp_search_ph')} aria-label={t('evp_aria_search')}
                className="w-full bg-white/[0.04] border border-white/10 text-white text-sm rounded-xl pl-9 pr-8 py-2.5 focus:outline-none focus:border-red-500 transition-colors" />
              {query && (
                <button onClick={() => setQuery('')} aria-label={t('evp_aria_clear')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white cursor-pointer">
                  <i className="ri-close-circle-fill text-sm"></i>
                </button>
              )}
            </div>
          </div>
        </div>

        {loading ? (
          <Skeletons />
        ) : loadError ? (
          <StateBlock variant="error" action={{ label: t('btn_retry'), onClick: () => setReloadKey((k) => k + 1) }} />
        ) : shown.length === 0 ? (
          <div className="rk-card text-center" style={{ padding: '64px 24px', transform: 'none' }}>
            <div className="w-20 h-20 mx-auto mb-5 flex items-center justify-center rounded-2xl bg-red-600/10 border border-red-500/25 anim-float">
              <i className={`text-4xl text-red-400 ${isFiltering ? 'ri-search-eye-line' : 'ri-calendar-event-line'}`}></i>
            </div>
            <h2 className="rk-h3 text-white">
              {isFiltering ? t('evp_empty_none') : filter === 'past' ? t('evp_empty_past') : t('evp_empty_upcoming')}
            </h2>
            <p className="text-sm text-zinc-400 mt-2 max-w-sm mx-auto">
              {isFiltering ? t('evp_empty_filter_desc') : t('evp_empty_desc')}
            </p>
            {isFiltering ? (
              <button onClick={() => { setQuery(''); setCity('all'); }}
                className="mt-5 text-sm font-bold text-red-400 hover:text-red-300 cursor-pointer">{t('evp_see_all')}</button>
            ) : canPublish ? (
              <button onClick={() => navigate('/dashboard')} className="rk-btn rk-btn-primary mt-6" style={{ fontSize: '0.9rem', padding: '0.8rem 1.8rem' }}>
                {t('evp_publish_mine')}
              </button>
            ) : null}
          </div>
        ) : (
          <>
            {/* ── Destacado: la velada más cercana ── */}
            {next && nextBadge && (
              <Reveal>
                <article onClick={() => navigate(`/evento/${next.id}`)}
                  className="group grid md:grid-cols-[1.2fr_1fr] mb-6 bg-[#0c0c0c] border border-white/[0.08] rounded-3xl overflow-hidden hover:border-red-500/45 transition-all cursor-pointer"
                  style={{ boxShadow: '0 24px 70px rgba(0,0,0,0.5)' }}>
                  <div className="relative h-52 md:h-[300px] bg-gradient-to-br from-zinc-900 to-black overflow-hidden">
                    {next.image_url ? (
                      <img src={next.image_url} alt={next.title} className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-700" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center rk-grid-bg"><i className="ri-sword-line text-6xl text-white/10"></i></div>
                    )}
                    <div className="absolute inset-0" style={{ background: 'linear-gradient(to top, rgba(12,12,12,0.85) 0%, transparent 55%)' }} />
                    <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-red-600 to-transparent" />
                    <span className="absolute top-4 left-4 text-[11px] font-black tracking-wider uppercase text-white bg-red-600 px-3 py-1 rounded-full shadow-lg shadow-red-600/40">
                      {t('evp_next_label')}
                    </span>
                  </div>
                  <div className="p-6 sm:p-8 flex flex-col justify-center">
                    <p className="rk-eyebrow" style={{ color: '#E10600' }}>{(() => { const c = countdown(nextBadge.days); return t(c.key, { n: c.n }); })()}</p>
                    <h2 style={{ fontFamily: "'Bebas Neue', sans-serif" }} className="text-3xl sm:text-4xl text-white leading-[0.95] mt-2 group-hover:text-red-300 transition-colors">
                      {next.title}
                    </h2>
                    <div className="flex flex-col gap-1.5 mt-4 text-sm text-zinc-400">
                      <span className="flex items-center gap-2"><i className="ri-calendar-line text-zinc-600"></i>{nextBadge.label}</span>
                      {next.location && <span className="flex items-center gap-2"><i className="ri-map-pin-line text-zinc-600"></i>{next.location}</span>}
                      {next.org?.full_name && <span className="flex items-center gap-2"><i className="ri-trophy-line text-zinc-600"></i>{next.org.full_name}</span>}
                    </div>
                    <div className="flex items-center gap-3 mt-6 flex-wrap">
                      <span className="rk-btn rk-btn-primary" style={{ fontSize: '0.85rem', padding: '0.7rem 1.5rem' }}>{t('evp_view_event')}</span>
                      {next.hasTickets && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-3 py-2 rounded-lg">
                          <i className="ri-ticket-2-line"></i> {t('evp_tickets_onsale')}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              </Reveal>
            )}

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {grid.map((ev, i) => {
                const badge = dateBadge(ev.event_date, locale);
                const isPast = (badge?.days ?? 0) < 0;
                return (
                  <Reveal key={ev.id} delay={Math.min(i, 6) * 50}>
                    <article
                      onClick={() => navigate(`/evento/${ev.id}`)}
                      className={`group bg-[#0c0c0c] border border-white/[0.08] rounded-2xl overflow-hidden hover:border-red-500/40 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-red-600/15 transition-all duration-300 cursor-pointer h-full flex flex-col ${isPast ? 'opacity-70 hover:opacity-100' : ''}`}
                    >
                      {/* Poster */}
                      <div className="relative aspect-[16/10] bg-gradient-to-br from-zinc-900 to-black overflow-hidden">
                        {ev.image_url ? (
                          <img src={ev.image_url} alt={ev.title} loading="lazy" className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center rk-grid-bg">
                            <i className="ri-sword-line text-5xl text-white/10"></i>
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0c0c0c] via-transparent to-transparent" />
                        <div className="absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-red-600 to-transparent" />
                        {badge && (
                          <span className={`absolute top-3 left-3 text-[11px] font-bold px-2.5 py-1 rounded-full border backdrop-blur-sm ${badge.cls}`}>{t(badge.badgeKey)}</span>
                        )}
                        {ev.hasTickets && !isPast && (
                          <span className="absolute top-3 right-3 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 bg-emerald-500/20 border border-emerald-400/40 backdrop-blur-sm px-2 py-1 rounded-full">
                            <i className="ri-ticket-2-line"></i> {t('evp_tickets')}
                          </span>
                        )}
                      </div>
                      {/* Info */}
                      <div className="p-4 flex-1 flex flex-col">
                        <h3 style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: '0.01em' }} className="text-xl text-white leading-tight group-hover:text-red-300 transition-colors line-clamp-2">{ev.title}</h3>
                        {badge && <p className="text-xs text-zinc-400 mt-1.5 flex items-center gap-1.5"><i className="ri-calendar-line text-zinc-500"></i>{badge.label}</p>}
                        {ev.location && <p className="text-xs text-zinc-500 mt-1 flex items-center gap-1.5"><i className="ri-map-pin-line"></i>{ev.location}</p>}
                        <div className="flex items-center gap-2 mt-auto pt-3">
                          {ev.org?.avatar_url ? (
                            <img src={ev.org.avatar_url} alt="" className="w-6 h-6 rounded-lg object-cover border border-white/10" />
                          ) : (
                            <div className="w-6 h-6 rounded-lg bg-white/[0.06] border border-white/10 flex items-center justify-center"><i className="ri-trophy-line text-[10px] text-zinc-500"></i></div>
                          )}
                          <span className="text-xs text-zinc-400 truncate flex-1">{ev.org?.full_name || t('evp_promoter')}</span>
                          <span className="text-xs font-bold text-red-400 flex items-center gap-1 group-hover:gap-1.5 transition-all">{t('evp_see')} <i className="ri-arrow-right-line"></i></span>
                        </div>
                      </div>
                    </article>
                  </Reveal>
                );
              })}
            </div>

            {/* Llamada para promotoras: su sitio natural es el final de la cartelera */}
            {canPublish && (
              <div className="rk-card mt-8 p-6 flex items-center gap-5 flex-wrap sm:flex-nowrap" style={{ transform: 'none' }}>
                <div className="w-12 h-12 flex-shrink-0 flex items-center justify-center rounded-xl bg-red-600/12 border border-red-500/25 text-red-400">
                  <i className="ri-add-circle-line text-2xl"></i>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white">{t('evp_cta_title')}</p>
                  <p className="text-xs text-zinc-400 mt-0.5">{t('evp_cta_desc')}</p>
                </div>
                <button onClick={() => navigate('/dashboard')} className="rk-btn rk-btn-primary w-full sm:w-auto flex-shrink-0" style={{ fontSize: '0.82rem', padding: '0.7rem 1.4rem' }}>
                  {t('evp_cta_btn')}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <style>{`
        .rk-skeleton {
          background: linear-gradient(90deg, rgba(255,255,255,0.035) 25%, rgba(255,255,255,0.07) 50%, rgba(255,255,255,0.035) 75%);
          background-size: 200% 100%;
          animation: rankd-shimmer 1.6s linear infinite;
        }
        .rk-noscroll::-webkit-scrollbar { display: none; }
        .rk-noscroll { scrollbar-width: none; }
        @media (prefers-reduced-motion: reduce) { .rk-skeleton { animation: none; } }
      `}</style>

      <Footer />
    </div>
  );
}
