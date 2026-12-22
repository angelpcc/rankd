import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, type Profile } from '@/lib/supabase';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  onUpdate: () => void;
}

const ICON = { unverified: 'ri-shield-line', pending: 'ri-time-line', verified: 'ri-verified-badge-fill', rejected: 'ri-shield-cross-line' };

/** Verificación: en qué punto estás, qué hace falta y un botón para pedirla. */
export default function VerificationPanel({ profile, showToast, onUpdate }: Props) {
  const { t, i18n } = useTranslation();
  const [busy, setBusy] = useState(false);
  const status = profile.verification_status || 'unverified';
  const canAsk = status === 'unverified' || status === 'rejected';
  const who = profile.user_type === 'fighter' ? 'fighter' : 'org';

  const ask = async () => {
    setBusy(true);
    const { error } = await supabase.from('profiles').update({ verification_status: 'pending', verification_requested_at: new Date().toISOString() }).eq('id', profile.id);
    setBusy(false);
    showToast(t(error ? 'vp_toast_error' : 'vp_toast_sent'), error ? 'error' : 'success');
    if (!error) onUpdate();
  };

  return (
    <>
      <div className="ap-empty">
        <i aria-hidden className={ICON[status]} style={status === 'verified' ? { color: 'var(--ok)' } : undefined} />
        <h3>{t(`vp_status_${status}_label`)}</h3>
        <p>{status === 'pending' && profile.verification_requested_at
          ? t('ap_ve_pending_on', { date: new Date(profile.verification_requested_at).toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'es-ES', { day: 'numeric', month: 'long' }) })
          : t(`ap_ve_${status}`)}</p>
      </div>
      {canAsk && (
        <>
          <h2 className="ap-h2 mt-6 mb-3">{t('ap_ve_need')}</h2>
          <ul className="ap-list ap-ticks">
            {[1, 2, 3, 5].map((n) => <li key={n}><i aria-hidden className="ri-checkbox-blank-circle-line" />{t(`vp_req_${who}_${n}`)}</li>)}
          </ul>
          <button type="button" className="rk-cta w-full mt-5" disabled={busy} onClick={ask}>{t(busy ? 'vp_sending' : status === 'rejected' ? 'vp_reapply' : 'vp_request')}</button>
          <p className="ap-sub text-center mt-3">{t('ap_ve_how')}</p>
        </>
      )}
    </>
  );
}
