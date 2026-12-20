import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ADVISOR_ON } from '@/lib/advisor';
import { Item } from '@/components/app/ui';
import BottomSheet from '@/components/base/BottomSheet';
import { COMBOS, DISCIPLINES, LEVELS, MOVE_GROUPS, roundComboParts } from '../lib/combos';
import { uid, type CustomCombo, type Discipline, type Level, type RoundCombo } from '../lib/session';

interface Props {
  rounds: number;
  value: RoundCombo[];
  onChange: (next: RoundCombo[]) => void;
  defaultDiscipline?: Discipline;
  customCombos: CustomCombo[];
  onSaveCustom: (c: CustomCombo) => void;
  onDeleteCustom: (id: string) => void;
  /** Solo con el Asesor activo: reparte una combinación por asalto. */
  onAdvisor: () => Promise<boolean>;
  onClose: () => void;
}

const PAGE = 20;

/**
 * Qué combinación toca en cada asalto, en una sola hoja que avanza:
 * asaltos → elegir → (si hace falta) montar una propia.
 */
export default function CombosLibrary({ rounds, value, onChange, defaultDiscipline, customCombos, onSaveCustom, onDeleteCustom, onAdvisor, onClose }: Props) {
  const { t } = useTranslation();
  const [round, setRound] = useState<number | null>(null);
  const [building, setBuilding] = useState(false);
  const [moves, setMoves] = useState<string[]>([]);
  const [disc, setDisc] = useState<Discipline>(defaultDiscipline ?? 'boxing');
  const [level, setLevel] = useState<Level | 'all'>('all');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [asking, setAsking] = useState(false);

  const text = (ms: string[]) => ms.map((m) => t(`tm_move_${m}`, m)).join(', ');
  const of = (rc: RoundCombo) => { const p = roundComboParts(rc); return p.text || text(p.moves); };
  const put = (i: number, rc: RoundCombo) => onChange(Array.from({ length: rounds }, (_, k) => (k === i ? rc : value[k] ?? null)));
  const pick = (rc: RoundCombo) => { if (round !== null) put(round, rc); setRound(null); };

  if (building) {
    const groups = MOVE_GROUPS.filter((g) => disc !== 'boxing' || !['kicks', 'grappling'].includes(g.key)).filter((g) => g.key !== 'grappling' || disc === 'mma');
    const save = () => {
      const c: CustomCombo = { id: uid(), moves, discipline: disc, focus: [], createdAt: Date.now() };
      onSaveCustom(c); setBuilding(false); setMoves([]);
      pick({ kind: 'custom', text: text(moves), moves });
    };
    return (
      <BottomSheet open onClose={onClose} onBack={() => setBuilding(false)} title={t('tm_create_combo')}
        footer={<button type="button" className="rk-cta w-full" disabled={moves.length === 0} onClick={save}>{t('mc_save')}</button>}>
        <div className="space-y-5">
          <div className="flex items-center gap-2">
            <p className="tm-seq flex-1" data-empty={moves.length === 0 || undefined}>{moves.length ? text(moves) : t('ap_tm_tap_moves')}</p>
            <button type="button" className="ap-icon" aria-label={t('tm_remove_last')} disabled={moves.length === 0} onClick={() => setMoves((m) => m.slice(0, -1))}><i aria-hidden className="ri-delete-back-2-line" /></button>
          </div>
          {groups.map((g) => (
            <div key={g.key}>
              <p className="ap-legend">{t(`tm_movecat_${g.key}`)}</p>
              <div className="ap-chips">{g.tokens.map((k) => <button key={k} type="button" onClick={() => setMoves((m) => [...m, k])}>{t(`tm_move_${k}`, k)}</button>)}</div>
            </div>
          ))}
        </div>
      </BottomSheet>
    );
  }

  if (round !== null) {
    const q = query.trim().toLowerCase();
    const mine = customCombos.filter((c) => !q || text(c.moves).toLowerCase().includes(q));
    const list = COMBOS.filter((c) => c.discipline === disc && (level === 'all' || c.level === level) && (!q || text(c.moves).toLowerCase().includes(q)));
    return (
      <BottomSheet open onClose={onClose} onBack={() => setRound(null)} title={t('tm_round_n', { n: round + 1 })}
        footer={<button type="button" className="rk-nav-btn w-full" onClick={() => setBuilding(true)}>{t('tm_create_combo')}</button>}>
        <div className="grid grid-cols-2 gap-2">
          <select className="ap-input" value={disc} aria-label={t('tm_filter_discipline')} onChange={(e) => { setDisc(e.target.value as Discipline); setLimit(PAGE); }}>{DISCIPLINES.map((d) => <option key={d} value={d}>{t(`tm_disc_${d}`)}</option>)}</select>
          <select className="ap-input" value={level} aria-label={t('tm_filter_level')} onChange={(e) => { setLevel(e.target.value as Level | 'all'); setLimit(PAGE); }}>
            <option value="all">{t('ap_tm_any_level')}</option>
            {LEVELS.map((l) => <option key={l} value={l}>{t(`tm_level_${l}`)}</option>)}
          </select>
        </div>
        <input type="search" className="ap-input mt-2" value={query} placeholder={t('tm_search_ph')} aria-label={t('tm_search_ph')} onChange={(e) => setQuery(e.target.value)} />
        {mine.length > 0 && (
          <>
            <p className="ap-legend mt-5">{t('tm_my_combos')}</p>
            <div className="ap-list ap-list--raised">
              {mine.map((c) => (
                <div key={c.id} className="tm-row">
                  <button type="button" onClick={() => pick({ kind: 'custom', text: text(c.moves), moves: c.moves })}><span>{text(c.moves)}</span></button>
                  <button type="button" className="ap-icon" aria-label={`${t('ap_delete')}: ${text(c.moves)}`} onClick={() => { if (window.confirm(t('ap_tm_confirm_combo'))) onDeleteCustom(c.id); }}><i aria-hidden className="ri-delete-bin-line" /></button>
                </div>
              ))}
            </div>
          </>
        )}
        {list.length > 0 ? (
          <div className="ap-list ap-list--raised mt-4">
            {list.slice(0, limit).map((c) => <div key={c.id} className="tm-row"><button type="button" onClick={() => pick({ kind: 'library', comboId: c.id })}><span>{text(c.moves)}{level === 'all' && <small>{t(`tm_level_${c.level}`)}</small>}</span></button></div>)}
          </div>
        ) : mine.length === 0 && <p className="ap-sub mt-4">{t('tm_no_results')}</p>}
        {list.length > limit && <button type="button" className="rk-nav-btn w-full mt-4" onClick={() => setLimit((n) => n + PAGE)}>{t('ap_more_items')}</button>}
      </BottomSheet>
    );
  }

  const filled = value.slice(0, rounds).some(Boolean);
  return (
    <BottomSheet open onClose={onClose} title={t('ap_tm_combos')} footer={<button type="button" className="rk-cta w-full" onClick={onClose}>{t('ap_tm_done')}</button>}>
      <div className="ap-list ap-list--raised">
        {Array.from({ length: rounds }, (_, i) => {
          const rc = value[i] ?? null;
          return (
            <div key={i} className="tm-row">
              <button type="button" onClick={() => setRound(i)}><span>{t('tm_round_n', { n: i + 1 })}<small>{rc ? of(rc) : t('ap_tm_free')}</small></span></button>
              {rc && <button type="button" className="ap-icon" aria-label={`${t('tm_clear')}: ${t('tm_round_n', { n: i + 1 })}`} onClick={() => put(i, null)}><i aria-hidden className="ri-close-line" /></button>}
            </div>
          );
        })}
      </div>
      {filled && value[0] && rounds > 1 && <button type="button" className="rk-nav-btn w-full mt-3" onClick={() => onChange(Array.from({ length: rounds }, () => value[0]))}>{t('ap_tm_same_all')}</button>}
      <div className="ap-list ap-list--raised mt-3">
        <Item icon="ri-chat-3-line" label={t('ap_tm_advisor')} hint={ADVISOR_ON ? undefined : t('ap_soon')} disabled={!ADVISOR_ON || asking}
          onClick={async () => { setAsking(true); await onAdvisor(); setAsking(false); }} />
      </div>
    </BottomSheet>
  );
}
