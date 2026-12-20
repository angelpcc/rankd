import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/hooks/useAuth';
import { useSEO } from '@/hooks/useSEO';
import PublicPage from '@/components/app/PublicPage';
import { ShellLoading } from '@/components/app/AppShell';
import { Empty, ScreenHead } from '@/components/app/ui';
import { showToast } from '@/components/app/toast';

const PENDING_KEY = 'rankd_pending_invite';
const saved = () => { try { return localStorage.getItem(PENDING_KEY); } catch { return null; } };

// Un entrenador abre el enlace de su gimnasio. Si no ha entrado, se guarda el
// código, pasa por /auth y al volver acepta.
export default function ClubInvitePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { user, loading, refetchProfile } = useAuth();
  const code = params.get('code') || saved() || '';
  const [info, setInfo] = useState<{ found: boolean; status?: string; gym?: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  useSEO({ title: `${t('cl_join_title')} | RANKD`, description: t('cl_join_desc') });

  const load = useCallback(async () => {
    setFailed(false);
    if (!code) { setInfo({ found: false }); return; }
    const { data, error } = await supabase.rpc('rk_gym_invite_info', { p_code: code });
    if (error) { setFailed(true); return; }
    setInfo((data as typeof info) || { found: false });
  }, [code]);
  useEffect(() => { void load(); }, [load]);

  const accept = async () => {
    setBusy(true);
    const { data, error } = await supabase.rpc('rk_accept_gym_invite', { p_code: code });
    const res = data as { ok?: boolean; error?: string } | null;
    if (error || !res?.ok) {
      setBusy(false);
      showToast(t(res?.error === 'invalid' ? 'cl_join_error_invalid' : 'cl_join_error_generic'), 'error');
      return;
    }
    try { localStorage.removeItem(PENDING_KEY); } catch { /* sin memoria local */ }
    refetchProfile?.();
    showToast(t('cl_join_success'));
    navigate('/club');
  };
  const enter = (to: string) => {
    try { localStorage.setItem(PENDING_KEY, code); } catch { /* sin memoria local */ }
    navigate(to);
  };

  const body = () => {
    if (failed) return <Empty icon="ri-wifi-off-line" title={t('ap_load_error')} action={t('mc_state_retry')} onAction={load} />;
    if (!info || loading) return <ShellLoading />;
    if (!info.found || (info.status && info.status !== 'pending')) {
      return <Empty icon="ri-link-unlink" title={t(info.found ? 'cl_join_already' : 'cl_join_not_found')} action={t('ap_nf_home')} onAction={() => navigate(user ? '/app' : '/beta')} />;
    }
    return (
      <>
        <ScreenHead title={info.gym || t('cl_join_title')} sub={t('cl_join_title')} />
        <p className="ap-read mb-5">{t('cl_join_desc')}</p>
        {user ? <button type="button" className="rk-cta w-full" disabled={busy} onClick={accept}>{t(busy ? 'mc_saving' : 'cl_join_accept')}</button> : (
          <div className="space-y-3">
            <button type="button" className="rk-cta w-full" onClick={() => enter('/auth?register=1')}>{t('cl_join_register')}</button>
            <button type="button" className="rk-nav-btn w-full" onClick={() => enter('/auth')}>{t('cl_join_login')}</button>
          </div>
        )}
      </>
    );
  };
  return <PublicPage>{body()}</PublicPage>;
}
