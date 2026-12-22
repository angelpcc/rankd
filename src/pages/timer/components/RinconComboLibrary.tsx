import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import BottomSheet from '@/components/base/BottomSheet';
import ComboStage from './combos/ComboStage';
import { shortOf, tokensOf } from './combos/strikes';
import { comboSpeech, tokenKey, type RinconCombo, type RinconConfig } from '../lib/rincon';

interface Props {
  config: RinconConfig;
  /** Las de este deporte, propias incluidas. */
  combos: RinconCombo[];
  /** Las que pueden salir ahora mismo. */
  active: RinconCombo[];
  onSelect: (ids: string[]) => void;
  onBuild: (c?: RinconCombo) => void;
  onDeleteCustom: (id: string) => void;
  onClose: () => void;
}

/** Qué combinaciones puede cantar la voz: el círculo marca y el resto las enseña. */
export default function RinconComboLibrary({ config, combos, active, onSelect, onBuild, onDeleteCustom, onClose }: Props) {
  const { t } = useTranslation();
  const [preview, setPreview] = useState<RinconCombo | null>(null);
  const on = new Set(active.map((c) => c.id));
  const toggle = (id: string) => { const next = new Set(on); if (next.has(id)) next.delete(id); else next.add(id); onSelect([...next]); };
  const sorted = [...combos].sort((a, b) => Number(b.isCustom) - Number(a.isCustom));
  const short = (c: RinconCombo) => tokensOf(c).map((x) => shortOf(x, t)).join('-');

  if (preview) {
    const added = on.has(preview.id), tokens = tokensOf(preview);
    return (
      <BottomSheet open onClose={onClose} onBack={() => setPreview(null)} title={short(preview)}
        footer={(
          <button type="button" className={added ? 'rk-nav-btn w-full' : 'rk-cta w-full'} onClick={() => { toggle(preview.id); setPreview(null); }}>
            <i aria-hidden className={added ? 'ri-close-line' : 'ri-add-line'} />{t(added ? 'ap_tm_demo_remove' : 'ap_tm_demo_add')}
          </button>
        )}>
        <ComboStage tokens={tokens} compact>
          {(now) => <ol className="cd-steps">{tokens.map((tok, i) => <li key={i} aria-current={i === now || undefined}><b>{shortOf(tok, t)}</b>{t(tokenKey(tok), { defaultValue: tok })}</li>)}</ol>}
        </ComboStage>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet open onClose={onClose} title={t('ap_cb_which')} footer={<button type="button" className="rk-cta w-full" onClick={onClose}>{t('ap_tm_done')}</button>}>
      <p className="ap-sub mb-3">{config.comboIds.length ? t('ap_tm_rc_chosen', { n: active.length }) : t('ap_tm_rc_auto', { n: active.length })} {t('ap_tm_demo_hint')}</p>
      <div className="ap-list ap-list--raised">
        {sorted.map((c) => (
          <div key={c.id} className="tm-row">
            <button type="button" className="tm-check" aria-pressed={on.has(c.id)} aria-label={comboSpeech(c, t)} onClick={() => toggle(c.id)}>
              <i aria-hidden className={on.has(c.id) ? 'ri-checkbox-circle-fill' : 'ri-checkbox-blank-circle-line'} />
            </button>
            <button type="button" className="tm-see" onClick={() => setPreview(c)}>
              <span>{c.isCustom && c.name !== c.notation ? c.name : comboSpeech(c, t)}<small>{short(c)}</small></span>
              {!c.isCustom && <i aria-hidden className="ri-play-circle-line" />}
            </button>
            {c.isCustom && (
              <>
                <button type="button" className="ap-icon" aria-label={`${t('tm_rc_edit')}: ${c.name}`} onClick={() => onBuild(c)}><i aria-hidden className="ri-pencil-line" /></button>
                <button type="button" className="ap-icon" aria-label={`${t('ap_delete')}: ${c.name}`} onClick={() => { if (window.confirm(t('ap_tm_confirm_combo'))) onDeleteCustom(c.id); }}><i aria-hidden className="ri-delete-bin-line" /></button>
              </>
            )}
          </div>
        ))}
      </div>
      <div className={`grid gap-2 mt-3 ${config.comboIds.length ? 'grid-cols-2' : ''}`}>
        <button type="button" className="rk-nav-btn" onClick={() => onBuild()}>{t('tm_create_combo')}</button>
        {config.comboIds.length > 0 && <button type="button" className="rk-nav-btn" onClick={() => onSelect([])}>{t('ap_tm_rc_reset')}</button>}
      </div>
    </BottomSheet>
  );
}
