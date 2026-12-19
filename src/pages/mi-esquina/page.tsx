import './resumen.css';
import './training.css';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { isMissingTable } from '@/lib/dbState';
import { todayISO } from '@/lib/opportunityDate';
import { useAuth } from '@/hooks/useAuth';
import { useSEO } from '@/hooks/useSEO';
import AppShell, { ShellLoading } from '@/components/app/AppShell';
import { LOGGED_EVENT, OPEN_LOG_EVENT } from '@/components/app/AppBars';
import { TRACK, panelTab, rememberTrack, type TrackId } from '@/components/app/nav';
import { showToast } from '@/components/app/toast';
import { Item, Switch } from '@/components/app/ui';
import RouteLoading from '@/router/RouteLoading';
import { trainingSummary, type TrainingRow } from './lib/trainingSummary';
import SignedOut from './components/SignedOut';
import GreetingLine from './components/GreetingLine';
import WeekStrip from './components/WeekStrip';
import TodayCard from './components/TodayCard';
import TodayFigures from './components/TodayFigures';
import FightPrep from './components/FightPrep';
import ActivationSteps from './components/ActivationSteps';
import AlertStack from './components/AlertStack';
import { DocumentExpiryAlert } from './components/DocumentsPanel';
import { GearReplacementAlert } from './components/GearChecklist';
import AgendaHub from './components/AgendaHub';
import WeightTracker from './components/WeightTracker';
import FuerzaSection from './components/FuerzaSection';
import FighterTraining from './components/FighterTraining';
import NutritionHub from './components/NutritionHub';
import RingHub from './components/RingHub';

const AsesorHub = lazy(() => import('./components/AsesorHub'));
const ShareProgress = lazy(() => import('./components/ShareProgress'));

// ════════════════════════════════════════════════════════════════
// Mi Esquina: Hoy, Agenda y Progreso.
//
// La pantalla abierta está en la dirección (?s=fuerza&tab=biblioteca), así que
// el botón de atrás del móvil vuelve a la anterior en vez de sacarte de aquí, y
// recargar no te devuelve al principio.
//   s     hoy (por defecto) · agenda · peso · fuerza · actividad · nutricion · ring
//   tab   pestaña de esa pantalla
//   date  día que se viene a registrar
//   kind  tipo de actividad ya elegido
// ════════════════════════════════════════════════════════════════

type Section = 'hoy' | 'agenda' | 'asesor' | 'compartir' | TrackId;

const TRACK_LABEL: Record<TrackId, string> = {
  peso: 'mc_pr_tab_weight',
  fuerza: 'mc_pr_tab_strength',
  actividad: 'mc_pr_tab_activity',
  nutricion: 'mc_nav_nutrition',
  ring: 'mc_nav_ring',
};

export default function MiEsquinaPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user, profile, loading } = useAuth();
  const [params, setParams] = useSearchParams();
  const [refreshKey, setRefreshKey] = useState(0);
  const [stats, setStats] = useState(() => trainingSummary([], []));
  const [ready, setReady] = useState(false);
  const bump = useCallback(() => setRefreshKey((k) => k + 1), []);

  useSEO({
    title: 'Mi Esquina | RANKD',
    description: 'Tu espacio de entrenamiento en RANKD: agenda, peso, fuerza, actividad y nutrición.',
  });

  const isHobby = profile?.athlete_mode === 'hobby';
  const mode: 'pro' | 'hobby' = isHobby ? 'hobby' : 'pro';
  const asked = params.get('s') || 'hoy';
  const isTrack = (TRACK as readonly string[]).includes(asked) && !(isHobby && asked === 'ring');
  const section: Section = asked === 'agenda' || asked === 'asesor' || asked === 'compartir' ? asked : isTrack ? (asked as TrackId) : 'hoy';
  const tab = params.get('tab') || undefined;
  const date = params.get('date') || undefined;
  const kind = params.get('kind') || undefined;

  useEffect(() => { if (isTrack) rememberTrack(asked as TrackId); }, [isTrack, asked]);
  useEffect(() => { window.scrollTo(0, 0); }, [section, tab]);

  useEffect(() => {
    window.addEventListener(LOGGED_EVENT, bump);
    return () => window.removeEventListener(LOGGED_EVENT, bump);
  }, [bump]);

  useEffect(() => {
    if (!profile?.id || section !== 'hoy') return;
    let alive = true;
    (async () => {
      const [act, str] = await Promise.all([
        supabase.from('activity_sessions').select('session_date, duration_min').eq('fighter_profile_id', profile.id),
        supabase.from('strength_sets').select('session_date').eq('fighter_profile_id', profile.id),
      ]);
      // Sin la migración 0043, la actividad está en la tabla antigua.
      const rows = isMissingTable(act.error)
        ? (await supabase.from('training_sessions').select('session_date, duration_min').eq('fighter_profile_id', profile.id)).data
        : act.data;
      if (!alive) return;
      setStats(trainingSummary((rows || []) as TrainingRow[], (str.data || []) as { session_date: string }[]));
      setReady(true);
    })();
    return () => { alive = false; };
  }, [profile?.id, section, refreshKey]);

  if (loading) return <RouteLoading />;
  if (!user || !profile) return <SignedOut />;

  const go = (s: Section, q: { tab?: string; date?: string; kind?: string } = {}, replace = false) => {
    const next = new URLSearchParams(s === 'hoy' ? {} : { s });
    Object.entries(q).forEach(([k, v]) => { if (v) next.set(k, v); });
    setParams(next, { replace });
  };
  const setTab = (id: string) => go(section, { tab: id }, true);
  const logActivity = (d?: string, k?: string) => go('actividad', { tab: 'registrar', date: d || todayISO(), kind: k });
  const logStrength = (d?: string) => go('fuerza', { tab: 'registrar', date: d });
  const common = { profile, showToast };

  return (
    <AppShell profile={profile} section={section}>
      {isTrack && (
        <Switch<TrackId> label={t('ap_nav_progress')} value={section as TrackId}
          items={TRACK.filter((id) => !(isHobby && id === 'ring')).map((id) => ({ id, label: t(TRACK_LABEL[id]) }))}
          onChange={(id) => go(id, {}, true)} />
      )}

      <div key={section} className="rk-section-in">
        {section === 'hoy' && (
          <div className="hoy">
            <GreetingLine name={(profile.full_name || '').split(' ')[0] || 'RANKD'} streak={stats.streak} totalSessions={ready ? stats.total : -1} />
            <WeekStrip activeDates={stats.weekActiveDates} onDayClick={(iso) => go('agenda', { date: iso })} />
            <TodayCard profile={profile} mode={mode} refreshKey={refreshKey}
              onStart={() => go('agenda')}
              onCreatePlan={() => go('agenda', { tab: 'planificar' })}
              onLog={() => window.dispatchEvent(new Event(OPEN_LOG_EVENT))}
              onLogWeight={() => window.dispatchEvent(new Event(OPEN_LOG_EVENT))}
              onGoStrength={() => logStrength()}
              onLogToday={(k) => logActivity(undefined, k)} />

            {!isHobby && <FightPrep profile={profile} />}

            {/* Como mucho un aviso: el primero que tenga algo que decir. */}
            <div className="one">
              {!isHobby && <DocumentExpiryAlert profile={profile} onOpen={() => navigate(panelTab(profile, 'documentos'))} />}
              {ready && (
                <AlertStack profile={profile} mode={mode} daysSinceActivity={stats.daysSinceActivity}
                  onAction={(k) => {
                    if (k === 'weigh_in_soon' || k === 'weight_stalled') go('peso');
                    else if (k === 'week_empty') go('agenda', { tab: 'planificar' });
                    else if (k === 'fight_soon') go('agenda');
                    else logActivity();
                  }} />
              )}
              <GearReplacementAlert profile={profile} onOpen={() => navigate(panelTab(profile, 'material'))} />
            </div>

            <TodayFigures profile={profile} week={stats.week} refreshKey={refreshKey}
              onWeight={() => go('peso')} onFood={() => go('nutricion')} onAgenda={() => go('agenda')} />

            <div className="ap-list">
              <Item icon="ri-timer-line" label={t('ap_timer')} onClick={() => navigate('/mi-esquina/timer')} />
            </div>

            {ready && (
              <ActivationSteps profile={profile} totalSessions={stats.total} showToast={showToast}
                onDefineGoal={() => go('agenda', { tab: 'planificar' })}
                onLogFirst={() => logActivity()}
                onGoPlanificar={() => go('agenda', { tab: 'planificar' })} />
            )}
          </div>
        )}

        {section === 'agenda' && (
          <AgendaHub {...common} mode={mode} tab={tab} onTab={setTab} date={date} onLogged={bump}
            onGoStrength={logStrength} onGoActivity={logActivity}
            onGoBoxing={(id) => navigate(`/mi-esquina/timer?session=${encodeURIComponent(id)}`)} />
        )}
        {section === 'asesor' && (
          <Suspense fallback={<ShellLoading />}>
            <AsesorHub {...common} initialTab={tab} onGoPlan={() => go('agenda', { tab: 'planificar' })} onGoAgenda={() => go('agenda')} />
          </Suspense>
        )}
        {section === 'compartir' && <Suspense fallback={<ShellLoading />}><ShareProgress {...common} mode={mode} /></Suspense>}
        {section === 'peso' && <WeightTracker {...common} mode={mode} />}
        {section === 'fuerza' && (
          <FuerzaSection {...common} tab={tab} onTab={setTab} initialDate={date} onLogged={bump}
            onGoAgenda={() => go('agenda', { tab: 'planificar' })} />
        )}
        {section === 'actividad' && (
          <FighterTraining {...common} initialDate={date} initialKind={kind} refreshKey={refreshKey}
            onLogged={bump} onGoAgenda={() => go('agenda')} />
        )}
        {section === 'nutricion' && <NutritionHub {...common} isHobby={!!isHobby} tab={tab} onTab={setTab} />}
        {section === 'ring' && <RingHub {...common} tab={tab} onTab={setTab} />}
      </div>
    </AppShell>
  );
}
