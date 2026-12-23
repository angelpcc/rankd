import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BlockHead } from '@/components/app/ui';
import Figure from '@/components/app/figure/Figure';
import { setGuard, useGuard } from '@/components/app/figure/guard';
import { GUARD, impactAt, strikeCamera, strikeMoves, strikeWork } from '@/components/app/figure/strikes';
import { comboSpeech, rinconUid, tokenKey, type RinconCombo, type RinconConfig } from '../../lib/rincon';
import { BuildSheet, ViewSheet } from './ComboSheet';
import StrikeSheet from './StrikeSheet';
import { DEFENSE, EMPTY_DRAFT, LEGS, PUNCHES, shortOf, sportOf, tokensOf, type Draft } from './strikes';
import './combos.css';

const MAX = 12;

interface Props {
  config: RinconConfig;
  combos: RinconCombo[];
  draft: Draft;
  onDraft: (d: Draft) => void;
  onSaveCustom: (c: RinconCombo) => void;
  onUpdateCustom: (c: RinconCombo) => void;
  onDeleteCustom: (id: string) => void;
  /** Prepara el temporizador con voz para que cante esta. */
  onTrain: (c: RinconCombo) => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

const stills = new Map<string, { anim: ReturnType<typeof strikeMoves>; at: number }>();
/** La imagen quieta de un golpe: el momento del impacto. */
const still = (tok: string) => {
  let s = stills.get(tok);
  if (!s) { const anim = strikeMoves([tok]); s = { anim, at: impactAt(anim[0]) }; stills.set(tok, s); }
  return s;
};

/**
 * Combinaciones: los golpes en una cuadrícula. Se toca uno, el muñeco enseña
 * cómo se hace y se añade; abajo se va montando la secuencia.
 */
export default function CombosScreen({ config, combos, draft, onDraft, onSaveCustom, onUpdateCustom, onDeleteCustom, onTrain, showToast }: Props) {
  const { t } = useTranslation();
  const guard = useGuard();
  const [strike, setStrike] = useState<string | null>(null);
  const [building, setBuilding] = useState(false);
  const [view, setView] = useState<RinconCombo | null>(null);
  // Recién guardada: se dice en la propia hoja, sin un aviso que tape los botones.
  const [fresh, setFresh] = useState(false);
  const mine = combos.filter((c) => c.isCustom);
  const ready = combos.filter((c) => !c.isCustom && c.sport === config.sport).slice(0, 8);

  const add = (tok: string) => {
    if (draft.tokens.length >= MAX) { showToast(t('ap_cb_max', { n: MAX }), 'error'); return; }
    onDraft({ ...draft, tokens: [...draft.tokens, tok] });
  };
  const save = () => {
    const notation = draft.tokens.join('-');
    const prev = combos.find((c) => c.id === draft.id && c.isCustom);
    const combo: RinconCombo = {
      id: prev?.id ?? rinconUid(), name: draft.name.trim() || notation, notation, sport: sportOf(draft.tokens, prev?.sport ?? config.sport),
      level: prev?.level ?? config.level, category: prev?.category ?? 'combinado', isCustom: true, createdAt: prev?.createdAt ?? Date.now(),
    };
    if (prev) onUpdateCustom(combo); else onSaveCustom(combo);
    onDraft(EMPTY_DRAFT); setBuilding(false); setFresh(true); setView(combo);
  };
  const edit = (c: RinconCombo) => { onDraft({ id: c.id, name: c.name === c.notation ? '' : c.name, tokens: tokensOf(c) }); setView(null); setBuilding(true); };
  const remove = (c: RinconCombo) => { if (!window.confirm(t('ap_tm_confirm_combo'))) return; onDeleteCustom(c.id); setView(null); };

  const grid = (list: readonly string[]) => (
    <ul className={guard === 'zurda' ? 'cb-grid is-left' : 'cb-grid'}>
      {list.map((tok) => {
        const s = still(tok), name = t(tokenKey(tok));
        return (
          <li key={tok}>
            <button type="button" className="cb-cell" onClick={() => setStrike(tok)}>
              <span className="cb-fig" aria-hidden><Figure base={GUARD} moves={s.anim} at={s.at} boxing path work={strikeWork(tok)} mirror={guard === 'zurda'} camera={strikeCamera(tok)} view={s.anim[0].mark?.startsWith('r') && s.anim[0].mark !== 'rh' ? 'body' : 'top'} /></span>
              <span className="cb-name">{/^\d$/.test(tok) && <b>{tok}</b>}{name}</span>
            </button>
            <button type="button" className="cb-plus" aria-label={`${t('ap_tm_demo_add')}: ${name}`} onClick={() => add(tok)}><i aria-hidden className="ri-add-line" /></button>
          </li>
        );
      })}
    </ul>
  );
  const strip = (list: RinconCombo[]) => (
    <ul className="cb-strip">
      {list.map((c) => (
        <li key={c.id}>
          <button type="button" onClick={() => { setFresh(false); setView(c); }}>
            <strong>{tokensOf(c).map((x) => shortOf(x, t)).join('-')}</strong>
            <span>{c.isCustom && c.name !== c.notation ? c.name : comboSpeech(c, t)}</span>
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="cb" data-tray={draft.tokens.length > 0 || undefined}>
      <div className="cb-guard" role="group" aria-label={t('ap_cb_guard')}>
        <p>{t('ap_cb_guard')}</p>
        {(['diestra', 'zurda'] as const).map((g) => <button key={g} type="button" aria-pressed={guard === g} onClick={() => setGuard(g)}>{t(`ap_cb_guard_${g}`)}</button>)}
      </div>

      {mine.length > 0 && <><BlockHead title={t('ap_cb_mine')} />{strip(mine)}</>}

      <BlockHead title={t('ap_cb_punches')} />
      {draft.tokens.length === 0 && mine.length === 0 && <p className="ap-sub cb-lead">{t('ap_cb_lead')}</p>}
      {grid(PUNCHES)}
      <BlockHead title={t('ap_cb_defense')} />
      {grid(DEFENSE)}
      <BlockHead title={t('ap_cb_legs')} />
      {grid(LEGS)}
      <BlockHead title={t('ap_cb_ready')} />
      {strip(ready)}

      {draft.tokens.length > 0 && (
        <div className="cb-tray" data-bottom-bar>
          <div>
            <button type="button" className="cb-tray-seq" aria-label={t('ap_cb_yours')} onClick={() => setBuilding(true)}>
              {draft.tokens.map((tok, i) => <span key={i} ref={i === draft.tokens.length - 1 ? (el) => { const p = el?.parentElement; if (p) p.scrollLeft = p.scrollWidth; } : undefined}>{shortOf(tok, t)}</span>)}
            </button>
            <button type="button" className="ap-icon" aria-label={t('tm_remove_last')} onClick={() => onDraft({ ...draft, tokens: draft.tokens.slice(0, -1) })}><i aria-hidden className="ri-delete-back-2-line" /></button>
            <button type="button" className="rk-cta" onClick={() => setBuilding(true)}>{t('ap_cb_see')}</button>
          </div>
        </div>
      )}

      {strike && <StrikeSheet token={strike} onClose={() => setStrike(null)} onAdd={() => { add(strike); setStrike(null); }} />}
      {building && (
        <BuildSheet tokens={draft.tokens} name={draft.name} editing={!!draft.id} onTokens={(tokens) => onDraft(tokens.length ? { ...draft, tokens } : EMPTY_DRAFT)}
          onName={(name) => onDraft({ ...draft, name })} onSave={save} onClose={() => setBuilding(false)} />
      )}
      {view && (
        <ViewSheet combo={view} fresh={fresh} onClose={() => setView(null)} onTrain={() => { setView(null); onTrain(view); }}
          onEdit={view.isCustom ? () => edit(view) : undefined} onDelete={view.isCustom ? () => remove(view) : undefined} />
      )}
    </div>
  );
}
