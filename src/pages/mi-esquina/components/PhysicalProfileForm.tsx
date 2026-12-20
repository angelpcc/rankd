import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import BottomSheet from '@/components/base/BottomSheet';
import { Field } from '@/components/app/ui';
import { loadPhysical, savePhysical, emptyPhysical, ageFromBirth, type FighterPhysical } from '@/lib/physicalProfile';
import { isoOf } from '@/lib/week';

interface Props {
  open: boolean;
  onClose: () => void;
  profileId: string;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** Se llama tras guardar, con los datos nuevos. */
  onSaved?: (p: FighterPhysical) => void;
}

const SEX = ['male', 'female', 'other'] as const;

/**
 * Tus datos: lo que no cambia de un día para otro (peso, altura, edad, sexo y
 * lesiones). Con eso se calculan las calorías. Ninguno es obligatorio.
 */
export default function PhysicalProfileForm({ open, onClose, profileId, showToast, onSaved }: Props) {
  const { t } = useTranslation();
  const [p, setP] = useState<FighterPhysical>(emptyPhysical());
  // El texto tal cual se escribe: si no, la coma de "65,5" desaparecía al teclearla.
  const [nums, setNums] = useState({ weight_kg: '', height_cm: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setLoading(true);
    loadPhysical(profileId).then(({ data }) => {
      if (!alive) return;
      const show = (n: number | null) => (n == null ? '' : String(n).replace('.', ','));
      setP(data);
      setNums({ weight_kg: show(data.weight_kg), height_cm: show(data.height_cm) });
      setLoading(false);
    });
    return () => { alive = false; };
  }, [open, profileId]);

  const set = <K extends keyof FighterPhysical>(k: K, v: FighterPhysical[K]) => setP((prev) => ({ ...prev, [k]: v }));
  const typeNum = (k: 'weight_kg' | 'height_cm', raw: string) => {
    const text = raw.replace(/[^\d.,]/g, '').slice(0, 5);
    const n = parseFloat(text.replace(',', '.'));
    setNums((v) => ({ ...v, [k]: text }));
    set(k, Number.isFinite(n) ? n : null);
  };

  const save = async () => {
    setSaving(true);
    const ok = await savePhysical(profileId, p);
    setSaving(false);
    if (!ok) { showToast(t('error_save'), 'error'); return; }
    showToast(t('mc_pp_saved'));
    onSaved?.(p);
    onClose();
  };
  const age = ageFromBirth(p.birth_date);

  return (
    <BottomSheet open={open} onClose={onClose} title={t('mc_pp_title')}
      footer={<button type="button" className="rk-cta w-full" disabled={saving || loading} onClick={save}>{t(saving ? 'mc_saving' : 'mc_save')}</button>}>
      {loading ? <p className="ap-sub py-10 text-center" role="status">{t('mc_state_loading')}</p> : (
        <div className="space-y-5">
          <p className="ap-sub">{t('mc_pp_intro')}</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('mc_pp_weight')}><input className="ap-input" inputMode="decimal" value={nums.weight_kg} onChange={(e) => typeNum('weight_kg', e.target.value)} /></Field>
            <Field label={t('mc_pp_height')}><input className="ap-input" inputMode="numeric" value={nums.height_cm} onChange={(e) => typeNum('height_cm', e.target.value)} /></Field>
          </div>
          <Field label={<>{t('mc_pp_birth')}{age !== null && ` · ${t('mc_pp_age', { n: age })}`}</>}>
            <input type="date" className="ap-input" value={p.birth_date ?? ''} max={isoOf(new Date())} onChange={(e) => set('birth_date', e.target.value || null)} />
          </Field>
          <div>
            <p className="ap-legend">{t('mc_pp_sex')}</p>
            <div className="ap-chips">{SEX.map((v) => <button key={v} type="button" aria-pressed={p.sex === v} onClick={() => set('sex', p.sex === v ? null : v)}>{t(`mc_pp_sex_${v}`)}</button>)}</div>
          </div>
          <Field label={t('mc_pp_injuries')}>
            <textarea className="ap-input" rows={2} maxLength={300} value={p.injuries_notes ?? ''} placeholder={t('mc_pp_injuries_ph')} onChange={(e) => set('injuries_notes', e.target.value || null)} />
          </Field>
        </div>
      )}
    </BottomSheet>
  );
}
