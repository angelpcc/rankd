import { useCallback, useEffect, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile, type Fighter, type FighterVideo, type FighterAchievement } from '@/lib/supabase';
import { isMissingTable } from '@/lib/dbState';
import { useFighterCompletion } from '@/hooks/useProfileCompletion';
import AppShell, { ShellLoading } from '@/components/app/AppShell';
import MeScreen, { MeHeader } from '@/components/app/MeScreen';
import { BlockHead, Item, ScreenHead, SwitchRow } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';
import GearHub from '@/pages/mi-esquina/components/GearHub';
import GymLink from '@/pages/mi-esquina/components/GymLink';
import DocumentsPanel from '@/pages/mi-esquina/components/DocumentsPanel';
import PhysicalProfileForm from '@/pages/mi-esquina/components/PhysicalProfileForm';
import FighterProfileForm from './FighterProfileForm';
import FighterVideos from './FighterVideos';
import FighterAchievements from './FighterAchievements';
import FighterOpportunities from './FighterOpportunities';
import MessagesPanel from './messages/MessagesPanel';
import VerificationPanel from './VerificationPanel';

// Perfil del peleador: una lista. Cada fila abre su pantalla y todas vuelven
// aquí. La pantalla abierta va en la dirección (?tab=), así que el botón de
// atrás del móvil funciona. Sin ?tab, la cuenta empieza en Hoy.

const HOBBY_HIDDEN = ['opportunities', 'applicants', 'verification', 'videos', 'achievements', 'documentos'];

export default function FighterDashboard({ profile: initial }: { profile: Profile }) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [profile, setProfile] = useState(initial);
  const [fighter, setFighter] = useState<Fighter | null>(null);
  const [videos, setVideos] = useState<FighterVideo[]>([]);
  const [achievements, setAchievements] = useState<FighterAchievement[]>([]);
  const [inGym, setInGym] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [physicalOpen, setPhysicalOpen] = useState(false);
  const completion = useFighterCompletion(profile, fighter);

  const isHobby = profile.athlete_mode === 'hobby';
  const asked = params.get('tab');
  const tab = asked && isHobby && HOBBY_HIDDEN.includes(asked) ? 'perfil' : asked;
  const open = (id: string) => setParams({ tab: id });
  const back = () => open('perfil');

  useEffect(() => { window.scrollTo(0, 0); }, [tab]);

  const load = useCallback(async () => {
    const [{ data: f }, gym] = await Promise.all([
      supabase.from('fighters').select('*').eq('profile_id', initial.id).maybeSingle(),
      supabase.from('gym_roster').select('id', { count: 'exact', head: true }).eq('fighter_profile_id', initial.id).eq('status', 'active'),
    ]);
    setInGym(!isMissingTable(gym.error) && (gym.count ?? 0) > 0);
    if (f) {
      setFighter(f);
      const [{ data: vids }, { data: achs }] = await Promise.all([
        supabase.from('fighter_videos').select('*').eq('fighter_id', f.id).order('created_at', { ascending: false }),
        supabase.from('fighter_achievements').select('*').eq('fighter_id', f.id).order('year', { ascending: false }),
      ]);
      setVideos(vids || []);
      setAchievements(achs || []);
    }
    setLoading(false);
  }, [initial.id]);

  useEffect(() => { void load(); }, [load]);

  // El login lleva aquí a quien compite. Su primera pantalla es Hoy.
  if (!tab || tab === 'overview' || tab === 'training') return <Navigate to="/mi-esquina" replace />;

  const isPublic = !!fighter?.is_public;
  const togglePublic = async (next: boolean) => {
    if (!fighter || busy) return;
    if (next && (!profile.full_name?.trim() || !fighter.discipline)) {
      showToast(t(!profile.full_name?.trim() ? 'dash_fighter_validation_name' : 'dash_fighter_validation_discipline'), 'error');
      open('profile');
      return;
    }
    setBusy(true);
    const { error } = await supabase.from('fighters').update({ is_public: next, updated_at: new Date().toISOString() }).eq('id', fighter.id);
    setBusy(false);
    if (error) { showToast(t('dash_visibility_error'), 'error'); return; }
    setFighter({ ...fighter, is_public: next });
    showToast(t(next ? 'dash_published_ok' : 'dash_hidden_ok'));
  };

  const common = { profile, showToast };
  const line = [
    fighter?.discipline && t(`disc_${fighter.discipline}`, { defaultValue: fighter.discipline }),
    !isHobby && fighter?.weight_class,
    !isHobby && fighter?.experience_level && t(`exp_${fighter.experience_level}`, { defaultValue: '' }),
  ].filter(Boolean).join(' · ');

  const home = () => (
    <MeScreen profile={profile}>
      <MeHeader name={profile.full_name || t('dash_tab_profile')} avatar={profile.avatar_url}
        line={line || t(isHobby ? 'ap_role_hobby' : 'ap_role_fighter')} onEdit={() => open('profile')} />

      {!isHobby && fighter && (
        <div className="ap-figs mb-3">
          {([['wins', 'dash_fighter_wins'], ['losses', 'dash_fighter_losses'], ['draws', 'dash_fighter_draws'], ['kos', 'dash_fighter_kos']] as const).map(([k, label]) => (
            <div key={k} className="ap-fig"><strong>{fighter[k] ?? 0}</strong><span>{t(label)}</span></div>
          ))}
        </div>
      )}

      {!isHobby && (
        <div className="ap-list">
          {!completion.isReady && (
            <Item icon="ri-edit-line" label={t('ap_complete')} value={`${completion.percent} %`} onClick={() => open('profile')} />
          )}
          {fighter && (
            <SwitchRow label={t('ap_visible')} hint={t(isPublic ? 'ap_visible_on' : 'ap_visible_off')} on={isPublic} disabled={busy} onChange={togglePublic} />
          )}
          {fighter && isPublic && (
            <Item icon="ri-external-link-line" label={t('ap_see_public')} onClick={() => navigate(`/fighter/${fighter.id}`)} />
          )}
        </div>
      )}

      {!isHobby && (
        <>
          <BlockHead title={t('ap_career')} />
          <div className="ap-list">
            <Item icon="ri-megaphone-line" label={t('dash_tab_opportunities')} onClick={() => open('opportunities')} />
            <Item icon="ri-video-line" label={t('dash_tab_videos')} value={videos.length || undefined} onClick={() => open('videos')} />
            <Item icon="ri-trophy-line" label={t('ap_titles')} value={achievements.length || undefined} onClick={() => open('achievements')} />
            <Item icon="ri-folder-shield-2-line" label={t('mc_nav_docs')} onClick={() => open('documentos')} />
            <Item icon="ri-shield-check-line" label={t('dash_tab_verification')} value={t(`ap_verif_${profile.verification_status || 'unverified'}`)} onClick={() => open('verification')} />
          </div>
        </>
      )}

      <BlockHead title={t('ap_training')} />
      <div className="ap-list">
        <Item icon="ri-body-scan-line" label={t('ap_body')} hint={t('ap_body_hint')} onClick={() => setPhysicalOpen(true)} />
        <Item icon="ri-t-shirt-line" label={t('mc_nav_gear')} onClick={() => open('material')} />
        {inGym && <Item icon="ri-building-4-line" label={t('dash_gym')} onClick={() => open('gimnasio')} />}
      </div>
    </MeScreen>
  );

  const screen = () => {
    switch (tab) {
      case 'profile': return (
        <>
          <ScreenHead title={t('ap_edit_profile')} onBack={back} />
          <FighterProfileForm profile={profile} fighter={fighter} isHobby={isHobby}
            onAvatar={(url) => setProfile((p) => ({ ...p, avatar_url: url }))}
            onSaved={(p, f) => { setProfile(p); setFighter(f); back(); }} />
        </>
      );
      case 'videos': return (
        <>
          <ScreenHead title={t('dash_tab_videos')} onBack={back} />
          <FighterVideos fighter={fighter} videos={videos} onChange={setVideos} onNeedProfile={() => open('profile')} />
        </>
      );
      case 'achievements': return (
        <>
          <ScreenHead title={t('ap_titles')} onBack={back} />
          <FighterAchievements fighter={fighter} items={achievements} onChange={setAchievements} onNeedProfile={() => open('profile')} />
        </>
      );
      case 'documentos': return <><ScreenHead title={t('mc_nav_docs')} onBack={back} /><DocumentsPanel {...common} /></>;
      case 'material': return <><ScreenHead title={t('mc_nav_gear')} onBack={back} /><GearHub {...common} mode={isHobby ? 'hobby' : 'pro'} /></>;
      case 'gimnasio': return <><ScreenHead title={t('dash_gym')} onBack={back} /><GymLink {...common} /></>;
      case 'opportunities': case 'applicants': return <><ScreenHead title={t('dash_tab_opportunities')} onBack={back} /><FighterOpportunities profile={profile} fighter={fighter} /></>;
      case 'messages': return <><ScreenHead title={t('dash_tab_messages')} /><MessagesPanel currentUserId={profile.id} /></>;
      case 'verification': return (
        <>
          <ScreenHead title={t('dash_tab_verification')} onBack={back} />
          <VerificationPanel {...common} onUpdate={async () => {
            const { data } = await supabase.from('profiles').select('*').eq('id', profile.id).maybeSingle();
            if (data) setProfile(data);
          }} />
        </>
      );
      default: return home();
    }
  };

  return (
    <AppShell profile={profile} section={`perfil-${tab}`} wide={tab === 'messages'}>
      {loading ? <ShellLoading /> : screen()}
      <PhysicalProfileForm open={physicalOpen} onClose={() => setPhysicalOpen(false)} profileId={profile.id} showToast={showToast} />
    </AppShell>
  );
}
