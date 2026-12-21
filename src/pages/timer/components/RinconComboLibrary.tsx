import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Field } from '@/components/app/ui';
import BottomSheet from '@/components/base/BottomSheet';
import ComboDemo from './ComboDemo';
import { PAD_NUMBERS, comboSpeech, notationTokens, padExtras, rinconUid, tokenKey, type RinconCombo, type RinconConfig } from '../lib/rincon';

interface Props {
  config: RinconConfig;
  /** Las de este deporte, propias incluidas. */
  combos: RinconCombo[];
  /** Las que pueden salir ahora mismo. */
  active: RinconCombo[];
  onSelect: (ids: string[]) => void;
  onSaveCustom: (c: RinconCombo) => void;
  onUpdateCustom: (c: RinconCombo) => void;
  onDeleteCustom: (id: string) => void;
  onClose: () => void;
  /** Aficionados: tocar una combinación enseña cómo se hace. */
  demo?: boolean;
}

/** Qué combinaciones puede cantar la voz: marcar, desmarcar o crear una. */
export default function RinconComboLibrary({ config, combos, active, onSelect, onSaveCustom, onUpdateCustom, onDeleteCustom, onClose, demo = false }: Props) {
  const { t } = useTranslation();
  const [edit, setEdit] = useState<{ id?: string; name: string; tokens: string[] } | null>(null);
  const [preview, setPreview] = useState<RinconCombo | null>(null);
  const on = new Set(active.map((c) => c.id));

  if (edit) {
    const save = () => {
      const notation = edit.tokens.join('-');
      const prev = combos.find((c) => c.id === edit.id);
      const combo: RinconCombo = { id: edit.id ?? rinconUid(), name: edit.name.trim() || notation, notation, sport: config.sport, level: prev?.level ?? config.level, category: prev?.category ?? 'combinado', isCustom: true, createdAt: prev?.createdAt ?? Date.now() };
      if (prev) onUpdateCustom(combo);
      else { onSaveCustom(combo); if (config.comboIds.length) onSelect([...config.comboIds, combo.id]); }
      setEdit(null);
    };
    const add = (k: string) => setEdit({ ...edit, tokens: [...edit.tokens, k] });
    return (
      <BottomSheet open onClose={onClose} onBack={() => setEdit(null)} title={t(edit.id ? 'tm_rc_edit_combo' : 'tm_create_combo')}
        footer={<button type="button" className="rk-cta w-full" disabled={edit.tokens.length === 0} onClick={save}>{t('mc_save')}</button>}>
        <div className="space-y-5">
          {demo && <ComboDemo tokens={edit.tokens} compact />}
          <div className="flex items-center gap-2">
            <p className="tm-seq flex-1" data-empty={edit.tokens.length === 0 || undefined}>{edit.tokens.length ? comboSpeech({ notation: edit.tokens.join('-') }, t) : t('ap_tm_tap_moves')}</p>
            <button type="button" className="ap-icon" aria-label={t('tm_remove_last')} disabled={edit.tokens.length === 0} onClick={() => setEdit({ ...edit, tokens: edit.tokens.slice(0, -1) })}><i aria-hidden className="ri-delete-back-2-line" /></button>
          </div>
          <div className="tm-pad">
            {[...PAD_NUMBERS, ...padExtras(config.sport)].map((k) => <button key={k} type="button" onClick={() => add(k)}><strong>{k}</strong>{t(tokenKey(k), { defaultValue: k })}</button>)}
          </div>
          <Field label={`${t('tm_rc_combo_name')} (${t('mc_optional')})`}><input className="ap-input" value={edit.name} maxLength={40} placeholder={t('tm_rc_combo_name_ph')} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></Field>
        </div>
      </BottomSheet>
    );
  }

  const toggle = (id: string) => { const next = new Set(on); if (next.has(id)) next.delete(id); else next.add(id); onSelect([...next]); };
  const sorted = [...combos].sort((a, b) => Number(b.isCustom) - Number(a.isCustom));

  if (preview) {
    const added = on.has(preview.id);
    return (
      <BottomSheet open onClose={onClose} onBack={() => setPreview(null)} title={comboSpeech(preview, t)}
        footer={(
          <button type="button" className={added ? 'rk-nav-btn w-full' : 'rk-cta w-full'} onClick={() => { toggle(preview.id); setPreview(null); }}>
            <i aria-hidden className={added ? 'ri-close-line' : 'ri-add-line'} />{t(added ? 'ap_tm_demo_remove' : 'ap_tm_demo_add')}
          </button>
        )}>
        <ComboDemo tokens={notationTokens(preview.notation)} />
      </BottomSheet>
    );
  }

  return (
    <BottomSheet open onClose={onClose} title={t('ap_tm_combos')} footer={<button type="button" className="rk-cta w-full" onClick={onClose}>{t('ap_tm_done')}</button>}>
      <p className="ap-sub mb-3">{config.comboIds.length ? t('ap_tm_rc_chosen', { n: active.length }) : t('ap_tm_rc_auto', { n: active.length })}{demo && ` ${t('ap_tm_demo_hint')}`}</p>
      <div className="ap-list ap-list--raised">
        {sorted.map((c) => (
          <div key={c.id} className="tm-row">
            {demo ? (
              <>
                <button type="button" className="tm-check" aria-pressed={on.has(c.id)} aria-label={comboSpeech(c, t)} onClick={() => toggle(c.id)}>
                  <i aria-hidden className={on.has(c.id) ? 'ri-checkbox-circle-fill' : 'ri-checkbox-blank-circle-line'} />
                </button>
                <button type="button" className="tm-see" onClick={() => setPreview(c)}>
                  <span>{comboSpeech(c, t)}<small>{c.isCustom && c.name !== c.notation ? `${c.name} · ${c.notation}` : c.notation}</small></span>
                  <i aria-hidden className="ri-play-circle-line" />
                </button>
              </>
            ) : (
              <button type="button" aria-pressed={on.has(c.id)} onClick={() => toggle(c.id)}>
                <i aria-hidden className={on.has(c.id) ? 'ri-checkbox-circle-fill' : 'ri-checkbox-blank-circle-line'} />
                <span>{comboSpeech(c, t)}<small>{c.isCustom && c.name !== c.notation ? `${c.name} · ${c.notation}` : c.notation}</small></span>
              </button>
            )}
            {c.isCustom && (
              <>
                <button type="button" className="ap-icon" aria-label={`${t('tm_rc_edit')}: ${c.name}`} onClick={() => setEdit({ id: c.id, name: c.name === c.notation ? '' : c.name, tokens: notationTokens(c.notation) })}><i aria-hidden className="ri-pencil-line" /></button>
                <button type="button" className="ap-icon" aria-label={`${t('ap_delete')}: ${c.name}`} onClick={() => { if (window.confirm(t('ap_tm_confirm_combo'))) onDeleteCustom(c.id); }}><i aria-hidden className="ri-delete-bin-line" /></button>
              </>
            )}
          </div>
        ))}
      </div>
      <div className={`grid gap-2 mt-3 ${config.comboIds.length ? 'grid-cols-2' : ''}`}>
        <button type="button" className="rk-nav-btn" onClick={() => setEdit({ name: '', tokens: [] })}>{t('tm_create_combo')}</button>
        {config.comboIds.length > 0 && <button type="button" className="rk-nav-btn" onClick={() => onSelect([])}>{t('ap_tm_rc_reset')}</button>}
      </div>
    </BottomSheet>
  );
}
