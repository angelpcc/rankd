import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import FigureStage from '@/components/app/figure/FigureStage';
import { GUARD, strikeMoves } from '@/components/app/figure/strikes';
import type { Move } from '@/components/app/figure/rig';
import { tokenKey } from '../lib/rincon';

const tipKey = (tok: string) => `ap_tm_tip_${tok.trim().toLowerCase().replace(/\s+/g, '_')}`;

/**
 * Un muñeco que hace la combinación en bucle, golpe a golpe, con su nombre
 * debajo y cómo se hace cada uno. Para aprender el patrón antes de añadirla.
 */
export default function ComboDemo({ tokens, compact = false }: { tokens: string[]; compact?: boolean }) {
  const { t } = useTranslation();
  const key = tokens.join('-');
  // Solo los golpes que el muñeco sabe hacer, recordando cuál era cada uno.
  const known = useMemo(() => key.split('-').filter(Boolean).map((tok, i) => ({ tok, i, move: strikeMoves([tok])[0] })).filter((x): x is { tok: string; i: number; move: Move } => !!x.move), [key]);
  const anim = useMemo(() => ({ base: GUARD, moves: known.map((x) => x.move) }), [known]);
  const [now, setNow] = useState(-1);
  const current = now >= 0 ? known[now]?.i : -1;
  const tips = [...new Set(known.map((x) => x.tok.toLowerCase() === '3h' ? '3' : x.tok))];

  return (
    <div className="cd">
      <FigureStage anim={anim} compact={compact} onMove={setNow} label={t('ap_tm_demo_fig')} />
      {tokens.length > 0 && (
        <ol className="cd-steps">
          {tokens.map((tok, i) => (
            <li key={`${tok}${i}`} aria-current={i === current || undefined}><b>{tok}</b>{t(tokenKey(tok), { defaultValue: tok })}</li>
          ))}
        </ol>
      )}
      {!compact && tips.length > 0 && (
        <div className="cd-tips">
          <p className="ap-legend">{t('ap_tm_demo_tips')}</p>
          <ul>{tips.map((tok) => <li key={tok}><strong>{t(tokenKey(tok), { defaultValue: tok })}</strong>{t(tipKey(tok))}</li>)}</ul>
        </div>
      )}
    </div>
  );
}
