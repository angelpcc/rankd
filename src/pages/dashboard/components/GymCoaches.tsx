import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type GymInvitation, type GymStaff, type Profile } from '@/lib/supabase';
import { isMissingTable } from '@/lib/dbState';
import BottomSheet from '@/components/base/BottomSheet';
import { ShellLoading } from '@/components/app/AppShell';
import { BlockHead, Empty, Face, Field, Item } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';

type Coach = GymStaff & { name: string | null; avatar: string | null };

const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[n % 31]).join('');
const linkOf = (code: string) => `${window.location.origin}${__BASE_PATH__.replace(/\/$/, '')}/unirse?code=${code}`;

/** Los entrenadores del gimnasio: quién está, y un enlace para invitar a otro. */
export default function GymCoaches({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const [coaches, setCoaches] = useState<Coach[] | null>(null);
  const [invites, setInvites] = useState<GymInvitation[]>([]);
  const [state, setState] = useState<'ok' | 'error' | 'missing'>('ok');
  const [inviting, setInviting] = useState(false);
  const [name, setName] = useState('');
  const [invite, setInvite] = useState<GymInvitation | null>(null);
  const [coach, setCoach] = useState<Coach | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [inv, st] = await Promise.all([
      supabase.from('gym_invitations').select('*').eq('org_profile_id', profile.id).eq('status', 'pending').order('created_at', { ascending: false }),
      supabase.from('gym_staff').select('*').eq('org_profile_id', profile.id).eq('status', 'active').order('created_at', { ascending: true }),
    ]);
    const error = inv.error || st.error;
    if (error) { setState(isMissingTable(error) ? 'missing' : 'error'); return; }
    const staff = (st.data || []) as GymStaff[];
    const { data: people } = staff.length ? await supabase.from('profiles').select('id, full_name, avatar_url').in('id', staff.map((s) => s.coach_profile_id)) : { data: [] };
    setState('ok');
    setInvites(inv.data as GymInvitation[]);
    setCoaches(staff.map((s) => { const p = people?.find((x) => x.id === s.coach_profile_id); return { ...s, name: p?.full_name ?? null, avatar: p?.avatar_url ?? null }; }));
  }, [profile.id]);
  useEffect(() => { void load(); }, [load]);

  const create = async () => {
    setBusy(true);
    const { data, error } = await supabase.from('gym_invitations').insert({ org_profile_id: profile.id, code: newCode(), invited_name: name.trim() || null, role: 'coach', status: 'pending' }).select().maybeSingle();
    setBusy(false);
    if (error || !data) { showToast(t('error_save'), 'error'); return; }
    setInvites((l) => [data as GymInvitation, ...l]);
    setName('');
    setInviting(false);
    setInvite(data as GymInvitation);
  };
  const share = async (i: GymInvitation) => {
    const url = linkOf(i.code);
    try {
      if (navigator.share) { await navigator.share({ text: t('ap_co_share_text'), url }); return; }
      await navigator.clipboard.writeText(url);
      showToast(t('cl_coaches_copied'));
    } catch { /* cerró el menú de compartir */ }
  };
  const revoke = async (i: GymInvitation) => {
    const { error } = await supabase.from('gym_invitations').update({ status: 'revoked' }).eq('id', i.id);
    if (error) { showToast(t('error_save'), 'error'); return; }
    setInvites((l) => l.filter((x) => x.id !== i.id));
    setInvite(null);
    showToast(t('cl_coaches_revoked'));
  };
  const remove = async (c: Coach) => {
    if (!window.confirm(t('ap_co_remove_ask', { who: c.name || t('ap_co_coach') }))) return;
    const { error } = await supabase.from('gym_staff').update({ status: 'inactive' }).eq('id', c.id);
    if (error) { showToast(t('error_save'), 'error'); return; }
    setCoaches((l) => l && l.filter((x) => x.id !== c.id));
    setCoach(null);
    showToast(t('cl_coaches_removed'));
  };

  if (state === 'missing') return <Empty icon="ri-user-voice-line" title={t('mc_coming_soon_title')} text={t('mc_coming_soon_desc')} />;
  if (state === 'error') return <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} />;
  if (!coaches) return <ShellLoading />;

  return (
    <>
      <button type="button" className="rk-cta w-full mb-4" onClick={() => setInviting(true)}>{t('cl_coaches_invite_btn')}</button>
      {coaches.length === 0 && invites.length === 0 && <Empty icon="ri-user-voice-line" title={t('ap_co_none')} text={t('ap_co_none_text')} />}
      {coaches.length > 0 && <div className="ap-list">{coaches.map((c) => <Item key={c.id} lead={<Face name={c.name} src={c.avatar} />} label={c.name || t('ap_co_coach')} onClick={() => setCoach(c)} />)}</div>}
      {invites.length > 0 && (
        <>
          <BlockHead title={t('cl_coaches_pending_title')} />
          <div className="ap-list">{invites.map((i) => <Item key={i.id} icon="ri-time-line" label={i.invited_name || t('ap_co_no_name')} hint={i.code} onClick={() => setInvite(i)} />)}</div>
        </>
      )}

      <BottomSheet open={inviting} onClose={() => setInviting(false)} title={t('cl_coaches_invite_btn')}
        footer={<button type="button" className="rk-cta w-full" disabled={busy} onClick={create}>{t(busy ? 'mc_saving' : 'ap_co_create')}</button>}>
        <Field label={t('cl_coaches_name_label')} hint={t('ap_co_name_hint')}><input className="ap-input" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} /></Field>
      </BottomSheet>
      {invite && (
        <BottomSheet open onClose={() => setInvite(null)} title={invite.invited_name || t('ap_co_no_name')}
          footer={(
            <div className="grid grid-cols-2 gap-2">
              <button type="button" className="rk-nav-btn" onClick={() => revoke(invite)}>{t('cl_coaches_revoke')}</button>
              <button type="button" className="rk-cta" onClick={() => share(invite)}>{t('ap_co_share')}</button>
            </div>
          )}>
          <p className="ap-sub mb-3">{t('ap_co_link_hint')}</p>
          <p className="ap-note ap-note--raised" style={{ overflowWrap: 'anywhere', userSelect: 'all' }}>{linkOf(invite.code)}</p>
        </BottomSheet>
      )}
      {coach && (
        <BottomSheet open onClose={() => setCoach(null)} title={coach.name || t('ap_co_coach')}>
          <button type="button" className="rk-nav-btn w-full" onClick={() => remove(coach)}>{t('cl_coaches_remove_coach')}</button>
        </BottomSheet>
      )}
    </>
  );
}
