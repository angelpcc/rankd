import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase, type ClubSession, type Profile } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { isViewingAs } from '@/lib/viewAs';
import { useSEO } from '@/hooks/useSEO';
import { isMissingTable } from '@/lib/dbState';
import AppShell, { PageLoading } from '@/components/app/AppShell';
import MeScreen, { MeHeader } from '@/components/app/MeScreen';
import { BlockHead, Empty, Item, ScreenHead, Tabs } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';
import MessagesPanel from '@/pages/dashboard/components/messages/MessagesPanel';
import OrgProfileForm from '@/pages/dashboard/components/OrgProfileForm';
import ClubPlan from './components/ClubPlan';
import ClubRoster from './components/ClubRoster';
import { addDays, isoOf, mondayOf, partOf, typeOf } from './lib';

// Espacio del entrenador: Inicio (qué toca), Plan, su gente y Perfil. La cuenta
// de gimnasio entra aquí a "Mi club": el plan y los boxeadores, en dos pestañas.

export default function ClubPage() {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const { user, profile, loading: authLoading, refetchProfile } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'inicio';
  const open = (id: string) => setParams(id === 'inicio' ? {} : { tab: id });

  const [resolving, setResolving] = useState(true);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [orgName, setOrgName] = useState('');
  // Entrenador que trabaja por su cuenta (su club es él mismo).
  const [freelance, setFreelance] = useState(false);
  // Entrenador sin gimnasio Y sin haber elegido todavía cómo trabaja.
  const [freelanceChoice, setFreelanceChoice] = useState(false);
  const [starting, setStarting] = useState(false);
  const [stats, setStats] = useState({ boxers: 0, sessionsWeek: 0 });
  const [upcoming, setUpcoming] = useState<ClubSession[]>([]);
  // Lo que se acaba de editar, para pintarlo sin esperar a la base.
  const [edited, setEdited] = useState<Partial<Profile>>({});

  useSEO({ title: 'Espacio de entrenador | RANKD', description: 'Dirige el trabajo de tu grupo: plan semanal del club, tus boxeadores y el temporizador de asaltos.' });

  useEffect(() => { window.scrollTo(0, 0); }, [tab]);

  useEffect(() => { if (!authLoading && !user && !isViewingAs()) navigate('/esquina'); }, [authLoading, user, navigate]);

  /**
   * ¿De qué "club" es este espacio?
   *
   *  · Gimnasio  → él mismo es el club.
   *  · Entrenador de un gimnasio → el gimnasio al que le vincula gym_staff.
   *  · Entrenador POR SU CUENTA → él mismo. Es un club de uno: se apunta con
   *    una fila de gym_staff consigo mismo, que es lo que deja constancia de
   *    que ha elegido trabajar así. No hace falta nada más en la base porque
   *    rk_is_gym_staff(org) ya da permiso cuando org = auth.uid(), así que la
   *    lista de alumnos, el plan y las asignaciones funcionan igual.
   *
   * Si es entrenador y todavía no ha elegido, `freelanceChoice` pone la
   * pantalla de elección en vez del callejón sin salida de antes.
   */
  const resolveOrg = useCallback(async () => {
    if (!profile) return;
    setResolving(true);
    setFreelanceChoice(false);
    if (profile.user_type === 'gym') {
      setOrgId(profile.id);
      const { data } = await supabase.from('organizations').select('org_name').eq('profile_id', profile.id).maybeSingle();
      setOrgName(data?.org_name || profile.full_name || '');
      setResolving(false);
      return;
    }
    const { data, error } = await supabase.from('gym_staff').select('org_profile_id')
      .eq('coach_profile_id', profile.id).eq('status', 'active');
    if (isMissingTable(error)) { setOrgId(null); setResolving(false); return; }

    const rows = data || [];
    // Un gimnasio de verdad manda sobre el espacio propio: si le han invitado,
    // lo normal es que quiera trabajar allí.
    const gym = rows.find((r) => r.org_profile_id !== profile.id);
    if (gym) {
      setOrgId(gym.org_profile_id);
      const { data: org } = await supabase.from('organizations').select('org_name').eq('profile_id', gym.org_profile_id).maybeSingle();
      setOrgName(org?.org_name || '');
      setResolving(false);
      return;
    }
    if (rows.some((r) => r.org_profile_id === profile.id)) {
      setOrgId(profile.id);
      setOrgName(profile.full_name || '');
      setFreelance(true);
      setResolving(false);
      return;
    }
    setOrgId(null);
    setFreelanceChoice(profile.user_type === 'coach');
    setResolving(false);
  }, [profile]);

  // Empezar a trabajar por su cuenta: deja la fila consigo mismo y entra.
  const startFreelance = useCallback(async () => {
    if (!profile) return;
    setStarting(true);
    const { error } = await supabase.from('gym_staff').upsert({
      org_profile_id: profile.id, coach_profile_id: profile.id,
      role: 'owner', status: 'active',
    }, { onConflict: 'org_profile_id,coach_profile_id' });
    setStarting(false);
    if (error) { showToast(t('error_save'), 'error'); return; }
    await resolveOrg();
  }, [profile, resolveOrg, t]);

  useEffect(() => { resolveOrg(); }, [resolveOrg]);

  // Cifras del resumen.
  const loadStats = useCallback(async () => {
    if (!orgId) return;
    const monday = mondayOf(new Date());
    const [{ count: boxers }, { count: sessionsWeek }, { data: next }] = await Promise.all([
      supabase.from('gym_roster').select('id', { count: 'exact', head: true }).eq('org_profile_id', orgId).eq('status', 'active'),
      supabase.from('club_sessions').select('id', { count: 'exact', head: true }).eq('org_profile_id', orgId).gte('session_date', isoOf(monday)).lte('session_date', isoOf(addDays(monday, 6))),
      supabase.from('club_sessions').select('*').eq('org_profile_id', orgId).gte('session_date', isoOf(new Date())).order('session_date', { ascending: true }).limit(4),
    ]);
    setUpcoming((next || []) as ClubSession[]);
    setStats({ boxers: boxers || 0, sessionsWeek: sessionsWeek || 0 });
  }, [orgId]);

  useEffect(() => { loadStats(); }, [loadStats, tab]);

  if (authLoading || !user || !profile || resolving) return <PageLoading />;

  const me = { ...profile, ...edited };
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const firstName = (me.full_name || '').split(' ')[0];

  const perfil = () => (
    <MeScreen profile={me}>
      <MeHeader name={me.full_name || t('dash_tab_profile')} avatar={me.avatar_url}
        line={orgName && !freelance ? `${t('ap_role_coach')} · ${orgName}` : t('ap_role_coach')} onEdit={() => open('profile')} />
      {(freelance || !orgId) && (
        <div className="ap-list">
          <Item icon="ri-building-4-line" label={t('cl_setup_join')} hint={t('cl_setup_join_desc')} onClick={() => navigate('/unirse')} />
        </div>
      )}
    </MeScreen>
  );

  // Entrenador sin gimnasio: elige entre montar su espacio o meter un código.
  const setup = () => (
    <>
      <ScreenHead title={t('cl_setup_title')} sub={t('cl_setup_desc')} />
      <div className="ap-list">
        <Item icon="ri-user-star-line" label={t('cl_setup_own')} hint={t('cl_setup_own_desc')} onClick={() => { if (!starting) void startFreelance(); }} />
        <Item icon="ri-building-4-line" label={t('cl_setup_join')} hint={t('cl_setup_join_desc')} onClick={() => navigate('/unirse')} />
      </div>
      <p className="ap-sub mt-3">{t('cl_setup_switch_note')}</p>
    </>
  );

  const inicio = () => (
    <>
      <ScreenHead title={firstName ? `${t('cl_sum_welcome')}, ${firstName}` : t('cl_sum_welcome')} sub={freelance ? t('cl_sum_eyebrow_own') : orgName || undefined} />
      <div className="ap-figs">
        <button type="button" className="ap-fig" onClick={() => open('roster')}><strong>{stats.boxers}</strong><span>{t(freelance ? 'cl_sum_students' : 'cl_sum_boxers', { count: stats.boxers })}</span></button>
        <button type="button" className="ap-fig" onClick={() => open('plan')}><strong>{stats.sessionsWeek}</strong><span>{t('cl_sum_sessions_week', { count: stats.sessionsWeek })}</span></button>
      </div>
      <BlockHead title={t('cl_sum_upcoming')} action={upcoming.length ? t('ap_see_plan') : undefined} onAction={() => open('plan')} />
      {upcoming.length === 0 ? (
        <Empty icon="ri-calendar-line" title={t('cl_sum_no_upcoming')} text={t('ap_plan_empty')} />
      ) : (
        <div className="ap-list">
          {upcoming.map((s) => (
            <Item key={s.id} icon={typeOf(s.session_type).icon} label={s.title}
              hint={[t(partOf(s.part_of_day).key), s.group_label].filter(Boolean).join(' · ')}
              value={s.session_date === isoOf(new Date()) ? t('cl_plan_today') : new Date(`${s.session_date}T12:00:00`).toLocaleDateString(locale, { weekday: 'short', day: 'numeric' })}
              onClick={() => open('plan')} />
          ))}
        </div>
      )}
      <button type="button" className="rk-cta w-full mt-4" onClick={() => open(stats.boxers === 0 ? 'roster' : 'plan')}>
        {t(stats.boxers > 0 ? 'cl_sum_quick_plan' : freelance ? 'cl_roster_add_own' : 'cl_roster_add')}
      </button>
    </>
  );

  const screen = () => {
    if (tab === 'messages' || tab === 'mensajes') return <><ScreenHead title={t('cl_nav_messages')} /><MessagesPanel currentUserId={profile.id} /></>;
    if (profile.user_type === 'coach' && tab === 'profile') {
      return (
        <>
          <ScreenHead title={t('ap_edit_profile')} onBack={() => open('perfil')} />
          <OrgProfileForm profile={me} org={null} onAvatar={(avatar_url) => setEdited((e) => ({ ...e, avatar_url }))}
            onSaved={(p) => { setEdited(p); void refetchProfile?.(); open('perfil'); }} />
        </>
      );
    }
    if (profile.user_type === 'coach' && tab === 'perfil') return perfil();
    if (!orgId) return freelanceChoice ? setup() : <Empty icon="ri-building-4-line" title={t('cl_no_gym_title')} text={t('cl_no_gym_desc')} />;

    const plan = <ClubPlan orgId={orgId} coachId={profile.id} showToast={showToast} />;
    const roster = <ClubRoster orgId={orgId} showToast={showToast} freelance={freelance} />;
    if (profile.user_type === 'gym') {
      const sub = tab === 'roster' ? 'roster' : 'plan';
      return (
        <>
          <ScreenHead title={t('ap_nav_club')} action={<button type="button" className="rk-nav-btn" onClick={() => navigate('/mi-esquina/timer')}><i aria-hidden className="ri-timer-line" />{t('cl_nav_timer')}</button>} />
          <Tabs items={[{ id: 'plan', label: t('ap_nav_plan') }, { id: 'roster', label: t('cl_nav_roster') }]} value={sub} onChange={open} />
          {sub === 'plan' ? plan : roster}
        </>
      );
    }
    if (tab === 'plan') return <><ScreenHead title={t(freelance ? 'cl_nav_plan_own' : 'cl_nav_plan')} />{plan}</>;
    if (tab === 'roster') return <><ScreenHead title={t(freelance ? 'cl_nav_roster_own' : 'cl_nav_roster')} />{roster}</>;
    return inicio();
  };

  return <AppShell profile={me} section={`club-${tab}`} wide={tab === 'messages'}>{screen()}</AppShell>;
}
