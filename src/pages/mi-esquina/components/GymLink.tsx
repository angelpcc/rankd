import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';
import { ShellLoading } from '@/components/app/AppShell';
import { BlockHead, Empty, SwitchRow } from '@/components/app/ui';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

interface RosterRow { id: string; org_profile_id: string; shares_activity: boolean; gym_name: string }

/**
 * Tu gimnasio: qué ve de ti. Nada de Mi Esquina sale de aquí si no se activa
 * el interruptor.
 */
export default function GymLink({ profile, showToast }: Props) {
  const { t } = useTranslation();
  const [rows, setRows] = useState<RosterRow[] | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase.from('gym_roster').select('id, org_profile_id, shares_activity')
      .eq('fighter_profile_id', profile.id).eq('status', 'active');
    if (!data?.length) { setRows([]); return; }
    const { data: orgs } = await supabase.from('organizations').select('profile_id, org_name').in('profile_id', [...new Set(data.map((r) => r.org_profile_id))]);
    const names = new Map((orgs || []).map((o) => [o.profile_id, o.org_name]));
    setRows(data.map((r) => ({ ...r, gym_name: names.get(r.org_profile_id) || t('dash_gym') })));
  }, [profile.id, t]);
  useEffect(() => { void load(); }, [load]);

  const share = async (row: RosterRow, next: boolean) => {
    const set = (v: boolean) => setRows((list) => (list || []).map((r) => (r.id === row.id ? { ...r, shares_activity: v } : r)));
    set(next);
    const { error } = await supabase.from('gym_roster').update({ shares_activity: next }).eq('id', row.id);
    if (error) set(!next);
    showToast(t(error ? 'error_save' : next ? 'cl_gym_link_sharing' : 'cl_gym_link_not_sharing'), error ? 'error' : 'success');
  };

  const leave = async (row: RosterRow) => {
    if (!window.confirm(t('ap_gy_leave_ask', { what: row.gym_name }))) return;
    const { error } = await supabase.from('gym_roster').update({ status: 'left' }).eq('id', row.id);
    if (error) { showToast(t('error_save'), 'error'); return; }
    setRows((list) => (list || []).filter((r) => r.id !== row.id));
    showToast(t('cl_gym_link_left'));
  };

  if (!rows) return <ShellLoading />;
  if (!rows.length) return <Empty icon="ri-building-4-line" title={t('ap_gy_empty')} text={t('ap_gy_empty_text')} />;

  return (
    <>
      {rows.map((row) => (
        <section key={row.id}>
          <BlockHead title={row.gym_name} />
          <div className="ap-list"><SwitchRow label={t('ap_gy_share')} hint={t('cl_gym_link_share_hint')} on={row.shares_activity} onChange={(v) => share(row, v)} /></div>
          <button type="button" className="rk-nav-btn w-full mt-3" onClick={() => leave(row)}>{t('cl_gym_link_leave')}</button>
        </section>
      ))}
    </>
  );
}
