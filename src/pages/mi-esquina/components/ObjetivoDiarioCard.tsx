import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import PhysicalProfileForm from './PhysicalProfileForm';
import { guardarKcalManual, KCAL_MAX, KCAL_MIN, type DailyTarget } from '../lib/objetivoDiario';

interface Props {
  profileId: string;
  target: DailyTarget;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** Tras guardar a mano o completar el perfil: hay que volver a calcular. */
  onChanged: () => void;
}

/**
 * El objetivo diario: la cifra, de dónde sale y poner la tuya si te la ha dado
 * un nutricionista. A partir de ahí toda la app usa esa.
 */
export default function ObjetivoDiarioCard({ profileId, target, showToast, onChanged }: Props) {
  const { t, i18n } = useTranslation();
  const fmt = (n: number) => Math.round(n).toLocaleString(i18n.language === 'en' ? 'en-GB' : 'es-ES');
  const [value, setValue] = useState(String(target.kcal));
  const [saving, setSaving] = useState(false);
  const [bodyOpen, setBodyOpen] = useState(false);

  const save = async (kcal: number | null) => {
    if (kcal != null && (!Number.isFinite(kcal) || kcal < KCAL_MIN || kcal > KCAL_MAX)) {
      showToast(t('mc_obj_out_of_range', { min: fmt(KCAL_MIN), max: fmt(KCAL_MAX) }), 'error');
      return;
    }
    setSaving(true);
    const r = await guardarKcalManual(profileId, kcal);
    setSaving(false);
    if (!r.ok) { showToast(t('error_save'), 'error'); return; }
    showToast(t(kcal == null ? 'mc_obj_reset_done' : r.soloEsteDispositivo ? 'mc_obj_saved_local' : 'mc_obj_saved'));
    if (kcal == null) setValue(String(target.calculatedKcal ?? target.kcal));
    onChanged();
  };

  const days = target.trainingDays == null
    ? t('mc_obj_days_none')
    : t(target.trainingDaysFrom === 'registro' ? 'mc_obj_days_real' : 'mc_obj_days_profile', { count: target.trainingDays });
  const direction = t(target.direction === 'bajar' ? 'mc_mp_dir_down' : target.direction === 'subir' ? 'mc_mp_dir_up' : 'mc_mp_dir_keep');

  return (
    <div className="space-y-4">
      <div>
        <p className="nu-goal"><strong>{fmt(target.kcal)}</strong> {t('mc_obj_kcal_day')}</p>
        <p className="ap-sub">{[direction, target.manual && t('mc_obj_manual_chip')].filter(Boolean).join(' · ')}</p>
      </div>
      <div className="ap-figs ap-figs--raised">
        {([[target.protein, 'ap_protein'], [target.carbs, 'ap_carbs'], [target.fat, 'ap_fat']] as const).map(([v, k]) => (
          <div key={k} className="ap-fig"><strong>{v}<small>g</small></strong><span>{t(k)}</span></div>
        ))}
      </div>

      {/* Sin los cuatro datos no es un cálculo tuyo: se dice y se arregla aquí. */}
      {!target.personalised && !target.manual && (
        <div className="ap-note ap-note--raised">
          <i aria-hidden className="ri-error-warning-line" />
          <span className="flex-1">{t('ap_np_need_body')}</span>
          <button type="button" className="ap-more" onClick={() => setBodyOpen(true)}>{t('ap_np_complete')}</button>
        </div>
      )}
      {target.aggressive && <p className="ap-note ap-note--raised"><i aria-hidden className="ri-error-warning-line" />{t('mc_mp_aggressive')}</p>}

      <div>
        <details className="ap-fold">
          <summary>{t('mc_obj_why')}</summary>
          <div className="ap-read space-y-2 pb-3">
            {target.manual ? <p>{t('mc_obj_manual_explain', { n: fmt(target.calculatedKcal ?? target.kcal) })}</p>
              : target.personalised && <><p>{t('mc_obj_explain_base', { m: fmt(target.maintenance), dias: days })}</p><p>{t(`mc_obj_explain_dir_${target.direction}`)}</p></>}
            <p>{t('mc_obj_explain_macros')}</p>
          </div>
        </details>
        <details className="ap-fold">
          <summary>{t('ap_np_own')}</summary>
          <form className="pt-1" onSubmit={(e) => { e.preventDefault(); void save(Number(value)); }}>
            <label className="ap-legend" htmlFor="rk-obj-kcal">{t('mc_obj_input_label')}</label>
            <div className="flex gap-2">
              <input id="rk-obj-kcal" className="ap-input flex-1 min-w-0" value={value} inputMode="numeric"
                onChange={(e) => setValue(e.target.value.replace(/\D/g, '').slice(0, 4))} />
              <button type="submit" className="rk-cta" disabled={saving || !value}>{t('mc_save')}</button>
            </div>
            <p className="ap-sub mt-2">{t('ap_np_own_hint')}</p>
            {target.manual && (
              <button type="button" className="rk-nav-btn w-full mt-3" disabled={saving} onClick={() => save(null)}>{t('mc_obj_reset', { n: fmt(target.calculatedKcal ?? target.kcal) })}</button>
            )}
          </form>
        </details>
      </div>

      <PhysicalProfileForm open={bodyOpen} onClose={() => setBodyOpen(false)} profileId={profileId} showToast={showToast} onSaved={onChanged} />
    </div>
  );
}
