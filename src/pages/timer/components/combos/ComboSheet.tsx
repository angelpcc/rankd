import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Field } from '@/components/app/ui';
import BottomSheet from '@/components/base/BottomSheet';
import { comboSpeech, tokenKey, type RinconCombo } from '../../lib/rincon';
import ComboStage from './ComboStage';
import { shortOf, tokensOf } from './strikes';

/** Lo que se está montando: verlo entero, mover o quitar golpes y guardarlo. */
export function BuildSheet({ tokens, name, editing, onTokens, onName, onSave, onClose }: {
  tokens: string[]; name: string; editing: boolean; onTokens: (t: string[]) => void; onName: (n: string) => void; onSave: () => void; onClose: () => void;
}) {
  const { t } = useTranslation();
  const [sel, setSel] = useState<number | null>(null);
  const at = sel !== null && sel < tokens.length ? sel : null;
  const move = (d: -1 | 1) => {
    if (at === null || !tokens[at + d]) return;
    const next = [...tokens];
    [next[at], next[at + d]] = [next[at + d], next[at]];
    onTokens(next); setSel(at + d);
  };
  const drop = () => {
    if (at === null) return;
    const next = tokens.filter((_, i) => i !== at);
    onTokens(next); setSel(null);
    if (next.length === 0) onClose();
  };
  return (
    <BottomSheet open onClose={onClose} title={t(editing ? 'tm_rc_edit_combo' : 'ap_cb_yours')}
      footer={<button type="button" className="rk-cta w-full" disabled={tokens.length === 0} onClick={onSave}>{t('ap_cb_save')}</button>}>
      <ComboStage tokens={tokens} compact>
        {(now) => (
          <ol className="cb-seq">
            {tokens.map((tok, i) => (
              <li key={i}>
                <button type="button" aria-pressed={at === i} data-now={i === now || undefined} aria-label={`${i + 1}. ${t(tokenKey(tok))}`} onClick={() => setSel(at === i ? null : i)}>{shortOf(tok, t)}</button>
              </li>
            ))}
          </ol>
        )}
      </ComboStage>
      {at === null ? <p className="ap-sub cb-hint">{t('ap_cb_hint_edit')}</p> : (
        <div className="cb-edit">
          <p>{t(tokenKey(tokens[at]))}</p>
          <button type="button" className="ap-icon" aria-label={t('ap_cb_left')} disabled={at === 0} onClick={() => move(-1)}><i aria-hidden className="ri-arrow-left-line" /></button>
          <button type="button" className="ap-icon" aria-label={t('ap_cb_right')} disabled={at === tokens.length - 1} onClick={() => move(1)}><i aria-hidden className="ri-arrow-right-line" /></button>
          <button type="button" className="ap-icon" aria-label={t('ap_tm_demo_remove')} onClick={drop}><i aria-hidden className="ri-delete-bin-line" /></button>
        </div>
      )}
      <Field label={`${t('tm_rc_combo_name')} (${t('mc_optional')})`}>
        <input className="ap-input" value={name} maxLength={40} placeholder={tokens.map((x) => shortOf(x, t)).join('-')} onChange={(e) => onName(e.target.value)} />
      </Field>
    </BottomSheet>
  );
}

/** Una combinación ya hecha: verla y entrenar con ella. */
export function ViewSheet({ combo, fresh, onTrain, onEdit, onDelete, onClose }: {
  combo: RinconCombo; fresh?: boolean; onTrain: () => void; onEdit?: () => void; onDelete?: () => void; onClose: () => void;
}) {
  const { t } = useTranslation();
  const tokens = tokensOf(combo);
  const plain = tokens.map((x) => shortOf(x, t)).join('-');
  return (
    <BottomSheet open onClose={onClose} title={combo.isCustom && combo.name !== combo.notation ? combo.name : plain}
      footer={<button type="button" className="rk-cta w-full" onClick={onTrain}><i aria-hidden className="ri-user-voice-line" />{t('ap_cb_train')}</button>}>
      {fresh && <p className="cb-fresh"><i aria-hidden className="ri-checkbox-circle-fill" />{t('ap_cb_saved')}</p>}
      <ComboStage tokens={tokens} compact>
        {(now) => (
          <ol className="cd-steps">
            {tokens.map((tok, i) => <li key={i} aria-current={i === now || undefined}><b>{shortOf(tok, t)}</b>{t(tokenKey(tok), { defaultValue: tok })}</li>)}
          </ol>
        )}
      </ComboStage>
      <p className="ap-sub mt-4">{t('ap_cb_train_hint', { x: comboSpeech({ notation: combo.notation }, t) })}</p>
      {(onEdit || onDelete) && (
        <div className="grid grid-cols-2 gap-2 mt-4">
          {onEdit && <button type="button" className="rk-nav-btn" onClick={onEdit}>{t('tm_rc_edit')}</button>}
          {onDelete && <button type="button" className="rk-nav-btn" onClick={onDelete}>{t('ap_delete')}</button>}
        </div>
      )}
    </BottomSheet>
  );
}
