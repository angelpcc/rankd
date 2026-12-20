import './ficha.css';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase, type Fighter, type FighterAchievement, type FighterVideo, type Profile } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { useSEO } from '@/hooks/useSEO';
import { isAdminEmail } from '@/lib/admin';
import { openChat } from '@/lib/conversations';
import { useTraits } from '@/lib/fighterOptions';
import PublicPage from '@/components/app/PublicPage';
import { ShellLoading } from '@/components/app/AppShell';
import { BlockHead, Empty, Facts, Item } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';
import { initialsOf } from '@/lib/initials';

interface Bout {
  id: string; result: 'a' | 'b' | 'draw'; rounds: number | null; weight_class: string | null;
  fighter_a_profile_id: string | null; fighter_a_name: string | null; fighter_b_profile_id: string | null; fighter_b_name: string | null;
  event: { id: string; title: string; event_date: string | null } | null;
}

const youtubeId = (url: string) => url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]+)/)?.[1];
const socialUrl = (net: 'instagram' | 'tiktok' | 'youtube' | 'twitter', v: string) => {
  if (/^https?:\/\//.test(v)) return v;
  const user = v.replace(/^@/, '');
  return { instagram: `https://instagram.com/${user}`, tiktok: `https://tiktok.com/@${user}`, youtube: `https://youtube.com/@${user}`, twitter: `https://x.com/${user}` }[net];
};
const SOCIAL = [['instagram', 'ri-instagram-line', 'Instagram'], ['tiktok', 'ri-tiktok-line', 'TikTok'], ['youtube', 'ri-youtube-line', 'YouTube'], ['twitter', 'ri-twitter-x-line', 'X']] as const;

/** La ficha pública de un peleador: quién es, su récord y cómo escribirle. */
export default function FighterPublicPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const traits = useTraits();
  const { user, profile: viewer } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [fighter, setFighter] = useState<Fighter | null>(null);
  const [videos, setVideos] = useState<FighterVideo[]>([]);
  const [titles, setTitles] = useState<FighterAchievement[]>([]);
  const [bouts, setBouts] = useState<Bout[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'missing'>('loading');
  const [busy, setBusy] = useState(false);
  useSEO({ title: `${profile?.full_name || t('ap_fi_fighter')} | RANKD`, description: profile?.bio || t('ap_fi_seo') });

  useEffect(() => {
    let alive = true;
    const load = async () => {
      setState('loading');
      // El enlace puede llevar el id de la ficha o el de la persona.
      const pick = (col: string) => supabase.from('fighters').select('*').eq(col, id).maybeSingle();
      const f = ((await pick('id')).data ?? (await pick('profile_id')).data) as Fighter | null;
      const { data: p } = await supabase.from('profiles').select('*').eq('id', f?.profile_id ?? id).maybeSingle();
      if (!alive) return;
      if (!p || p.user_type !== 'fighter') { setState('missing'); return; }
      setProfile(p); setFighter(f); setState('ready');
      if (!f) return;
      const [v, a, b] = await Promise.all([
        supabase.from('fighter_videos').select('*').eq('fighter_id', f.id).order('created_at', { ascending: false }),
        supabase.from('fighter_achievements').select('*').eq('fighter_id', f.id).order('year', { ascending: false }),
        supabase.from('event_bouts').select('id, fighter_a_profile_id, fighter_a_name, fighter_b_profile_id, fighter_b_name, result, rounds, weight_class, event:organization_events(id, title, event_date)')
          .or(`fighter_a_profile_id.eq.${p.id},fighter_b_profile_id.eq.${p.id}`).not('result', 'is', null),
      ]);
      if (!alive) return;
      setVideos(v.data || []);
      setTitles(a.data || []);
      setBouts(((b.data || []) as unknown as Bout[]).sort((x, y) => (y.event?.event_date || '').localeCompare(x.event?.event_date || '')));
    };
    if (id) void load(); else setState('missing');
    return () => { alive = false; };
  }, [id]);

  // Se llega desde muchos sitios: se vuelve a donde se estaba.
  const back = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/fighters'));

  const own = !!user && user.id === profile?.id;
  // Oculta es oculta: con el enlace tampoco se ve, salvo la propia.
  const hidden = state === 'ready' && !!fighter && !fighter.is_public && !own && !isAdminEmail(user?.email);

  if (state !== 'ready' || !profile || hidden) {
    return (
      <PublicPage>
        {state === 'loading' ? <ShellLoading /> : <Empty icon="ri-user-unfollow-line" title={t('ap_fi_missing')} text={t('ap_fi_missing_text')} action={t('nav_directory')} onAction={() => navigate('/fighters')} />}
      </PublicPage>
    );
  }

  // Entre peleadores no hay mensajes directos: se escriben a través de una oferta.
  const canWrite = !own && viewer?.user_type !== 'fighter';
  const locale = i18n.language === 'en' ? 'en-GB' : 'es-ES';
  const clips = [...(fighter?.highlight_video ? [{ id: 'main', url: fighter.highlight_video, title: t('ap_fi_highlight') }] : []), ...videos];
  const social = SOCIAL.filter(([k]) => profile[k]?.trim());

  const write = async () => {
    if (!user) { navigate('/auth'); return; }
    setBusy(true);
    const con = await openChat(user.id, profile.id);
    setBusy(false);
    if (con) navigate(`/dashboard?tab=messages&con=${con}`); else showToast(t('ap_ms_fail'), 'error');
  };
  const boutOf = (b: Bout) => {
    const isA = b.fighter_a_profile_id === profile.id;
    const out = b.result === 'draw' ? 'draw' : (b.result === 'a') === isA ? 'win' : 'loss';
    return { out, rival: (isA ? b.fighter_b_name : b.fighter_a_name) || '—' };
  };

  return (
    <PublicPage>
      <button type="button" className="ap-more fi-back" onClick={back}><i aria-hidden className="ri-arrow-left-line" />{t('ap_back')}</button>
      <header className="fi-top">
        {profile.avatar_url ? <img src={profile.avatar_url} alt="" /> : <span aria-hidden>{initialsOf(profile.full_name, 'R')}</span>}
        <div>
          <h1>{profile.full_name}{profile.verified && <i aria-label={t('vp_verified')} className="ri-verified-badge-fill ap-verified" />}</h1>
          {fighter && <p>{traits(fighter)}</p>}
          {fighter?.is_available && <p className="fi-free">{t('ap_fi_available')}</p>}
        </div>
      </header>

      {fighter ? (
        <div className="ap-figs">
          {([['wins', 'dash_fighter_wins'], ['losses', 'dash_fighter_losses'], ['draws', 'dash_fighter_draws'], ['kos', 'dash_fighter_kos']] as const).map(([k, l]) => (
            <p key={k} className="ap-fig"><strong>{fighter[k] ?? 0}</strong><span>{t(l)}</span></p>
          ))}
        </div>
      ) : <p className="ap-note">{t('ap_fi_no_sheet')}</p>}

      {canWrite && <button type="button" className="rk-cta w-full mt-4" disabled={busy} onClick={write}>{t('ap_ms_write')}</button>}
      {own && (
        <div className="ap-list mt-4">
          <Item icon="ri-edit-line" label={t('ap_edit_profile')} onClick={() => navigate('/dashboard?tab=profile')} />
        </div>
      )}

      {profile.bio && <p className="ap-read mt-5" style={{ whiteSpace: 'pre-wrap' }}>{profile.bio}</p>}

      {!!fighter?.looking_for?.length && <><BlockHead title={t('ap_fi_looking')} /><p className="ap-read">{fighter.looking_for.join(', ')}</p></>}

      {clips.length > 0 && (
        <>
          <BlockHead title={t('dash_tab_videos')} />
          <div className="fi-clips">
            {clips.map((v) => {
              const yt = youtubeId(v.url);
              return (
                <a key={v.id} href={v.url} target="_blank" rel="nofollow noopener noreferrer">
                  <span>{yt && <img src={`https://img.youtube.com/vi/${yt}/mqdefault.jpg`} alt="" loading="lazy" />}<i aria-hidden className="ri-play-fill" /></span>
                  <b>{v.title}</b>
                </a>
              );
            })}
          </div>
        </>
      )}

      {titles.length > 0 && (
        <>
          <BlockHead title={t('ap_titles')} />
          <div className="ap-list">
            {titles.map((a) => (
              <div key={a.id} className="ap-item" style={{ cursor: 'default' }}>
                <i aria-hidden className="ri-trophy-line" style={{ color: 'var(--gold)' }} />
                <span className="ap-item-text"><span>{a.title}</span><small>{[a.year, a.description].filter(Boolean).join(' · ')}</small></span>
              </div>
            ))}
          </div>
        </>
      )}

      {bouts.length > 0 && (
        <>
          <BlockHead title={t('ap_fi_bouts')} />
          <div className="ap-list">
            {bouts.map((b) => {
              const { out, rival } = boutOf(b);
              return (
                <Item key={b.id} icon={out === 'win' ? 'ri-checkbox-circle-line' : out === 'loss' ? 'ri-close-circle-line' : 'ri-indeterminate-circle-line'} label={t('ap_fi_vs', { who: rival })}
                  hint={[b.event?.title, b.event?.event_date && new Date(`${b.event.event_date}T12:00:00`).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })].filter(Boolean).join(' · ')}
                  value={t(`fh_${out}`)} disabled={!b.event} onClick={() => navigate(`/evento/${b.event!.id}`)} />
              );
            })}
          </div>
        </>
      )}

      {(fighter || profile.location) && (
        <>
          <BlockHead title={t('ap_fi_data')} />
          <Facts items={[[t('dash_gym'), fighter?.gym], [t('dash_coach'), fighter?.coach], [t('dash_location'), profile.location], [t('dash_nationality'), fighter?.nationality], [t('dash_age'), fighter?.age]]} />
        </>
      )}

      {social.length > 0 && (
        <>
          <BlockHead title={t('ap_fi_social')} />
          <div className="ap-list">
            {social.map(([k, icon, name]) => <Item key={k} icon={icon} label={name} value={/^https?:/.test(profile[k]!) ? undefined : profile[k]} href={socialUrl(k, profile[k]!.trim())} />)}
          </div>
        </>
      )}
    </PublicPage>
  );
}
