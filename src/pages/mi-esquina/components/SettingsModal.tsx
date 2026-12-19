import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase, Profile } from '@/lib/supabase';
import { isMissingTable } from '@/lib/dbState';
import BottomSheet from '@/components/base/BottomSheet';
import { SkeletonBox } from '@/components/base/Skeleton';
import { Field, SwitchRow } from '@/components/app/ui';

interface Props {
  profile: Profile;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  onClose: () => void;
}

interface Prefs {
  training_reminder_enabled: boolean;
  training_reminder_time: string;
  weight_reminder_enabled: boolean;
}

const DEFAULT_PREFS: Prefs = {
  training_reminder_enabled: true,
  training_reminder_time: '17:00',
  weight_reminder_enabled: false,
};

/**
 * Avisos: recordatorio de entreno y de peso. Guarda en
 * user_preferences (migración 0038) y useNotifications lo lee para decidir
 * si generar los recordatorios in-app (la campana) al abrir la app. El envío
 * push real es posterior — esto es solo la preferencia + el aviso in-app.
 */
export default function SettingsModal({ profile, showToast, onClose }: Props) {
  const { t } = useTranslation();
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from('user_preferences').select('*').eq('fighter_profile_id', profile.id).maybeSingle();
      if (isMissingTable(error)) { setUnavailable(true); setLoading(false); return; }
      if (data) {
        setPrefs({
          training_reminder_enabled: data.training_reminder_enabled,
          training_reminder_time: (data.training_reminder_time || '17:00').slice(0, 5),
          weight_reminder_enabled: data.weight_reminder_enabled,
        });
      }
      setLoading(false);
    })();
  }, [profile.id]);

  const save = async () => {
    setSaving(true);
    const { error } = await supabase.from('user_preferences').upsert({
      fighter_profile_id: profile.id,
      training_reminder_enabled: prefs.training_reminder_enabled,
      training_reminder_time: prefs.training_reminder_time,
      weight_reminder_enabled: prefs.weight_reminder_enabled,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'fighter_profile_id' });
    setSaving(false);
    if (error) { showToast(t('mc_set_save_fail'), 'error'); return; }
    showToast(t('mc_set_saved'));
    onClose();
  };

  return (
    <BottomSheet open onClose={onClose} title={t('ap_alerts')}
      footer={!loading && !unavailable && (
        <button onClick={save} disabled={saving} className="rk-cta w-full">{saving ? t('mc_saving') : t('mc_save')}</button>
      )}>
      {loading ? <SkeletonBox width="100%" height={120} />
        : unavailable ? <p className="ap-sub">{t('mc_set_unavailable')}</p>
          : (
            <div className="ap-list" style={{ background: 'var(--raised)' }}>
              <SwitchRow label={t('mc_set_training_toggle')} hint={t('mc_set_training_desc')} on={prefs.training_reminder_enabled}
                onChange={(v) => setPrefs((p) => ({ ...p, training_reminder_enabled: v }))} />
              {prefs.training_reminder_enabled && (
                <div className="px-4 pb-4">
                  <Field label={t('mc_set_training_time')}>
                    <input type="time" className="ap-input" style={{ background: 'var(--panel)' }} value={prefs.training_reminder_time}
                      onChange={(e) => setPrefs((p) => ({ ...p, training_reminder_time: e.target.value }))} />
                  </Field>
                </div>
              )}
              <SwitchRow label={t('mc_set_weight_toggle')} hint={t('mc_set_weight_desc')} on={prefs.weight_reminder_enabled}
                onChange={(v) => setPrefs((p) => ({ ...p, weight_reminder_enabled: v }))} />
            </div>
          )}
      <p className="ap-sub">{t('mc_set_hint')}</p>
    </BottomSheet>
  );
}
