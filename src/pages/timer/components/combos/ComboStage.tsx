import { useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import FigureStage from '@/components/app/figure/FigureStage';
import { useGuard } from '@/components/app/figure/guard';
import { comboCamera, GUARD, strikeMoves, strikeWork } from '@/components/app/figure/strikes';
import type { Move } from '@/components/app/figure/rig';

/**
 * El muñeco haciendo un golpe o una combinación entera en bucle. Dice cuál va
 * haciendo para que quien lo use encienda su ficha.
 */
export default function ComboStage({ tokens, compact, children }: { tokens: string[]; compact?: boolean; children?: (now: number) => ReactNode }) {
  const { t } = useTranslation();
  const guard = useGuard();
  const key = tokens.join('-');
  // Solo los golpes que el muñeco sabe hacer, recordando cuál era cada uno.
  const known = useMemo(() => key.split('-').filter(Boolean).map((tok, i) => ({ i, tok, move: strikeMoves([tok])[0] })).filter((x): x is { i: number; tok: string; move: Move } => !!x.move), [key]);
  const anim = useMemo(() => {
    // Quieto (con «reducir movimiento»), enseña el impacto del primero.
    const first = known[0]?.move;
    return { base: GUARD, moves: known.map((x) => x.move), rest: known.length === 1 ? 0.55 : 1, camera: comboCamera(known.map((x) => x.tok)), peak: first && (first.hit ?? first.keys.length - 1) };
  }, [known]);
  const work = useMemo(() => known.map((x) => strikeWork(x.tok)), [known]);
  const [now, setNow] = useState(-1);
  return (
    <>
      <FigureStage anim={anim} compact={compact} onMove={setNow} label={t('ap_tm_demo_fig')} boxing work={work} mirror={guard === 'zurda'} />
      {children?.(now >= 0 ? known[now]?.i ?? -1 : -1)}
    </>
  );
}
