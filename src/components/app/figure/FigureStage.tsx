import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Work } from './body/skin';
import Figure from './Figure';
import { handsOf, peakAt, type ExAnim } from './kit';
import { reducedMotion } from './motion';

/** El escenario claro, con pausa y cámara lenta. Dentro va la figura o un vídeo. */
export function Stage({ compact, playing, onPlaying, slow, onSlow, children }: {
  compact?: boolean; playing: boolean; onPlaying: (p: boolean) => void; slow: boolean; onSlow: (s: boolean) => void; children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="fs-stage" data-compact={compact || undefined}>
      {children}
      <button type="button" className="fs-play" aria-label={t(playing ? 'tm_pause' : 'tm_resume')} onClick={() => onPlaying(!playing)}>
        <i aria-hidden className={playing ? 'ri-pause-fill' : 'ri-play-fill'} />
      </button>
      <button type="button" className="fs-speed" aria-pressed={slow} onClick={() => onSlow(!slow)}>
        <i aria-hidden className="ri-slow-down-line" />{t('ap_tm_demo_slow')}
      </button>
    </div>
  );
}

/** La figura en su escenario. */
export default function FigureStage({ anim, label, compact, onMove, boxing, mirror, work }: {
  anim: ExAnim; label: string; compact?: boolean; onMove?: (i: number) => void;
  /** Golpes: con guantes. */
  boxing?: boolean;
  mirror?: boolean;
  /** Los músculos que trabajan, en rojo. */
  work?: Work | (Work | undefined)[];
}) {
  const [slow, setSlow] = useState(false);
  // Con «reducir movimiento» no arranca sola: enseña la postura clave, quieta.
  const [calm] = useState(reducedMotion);
  const [playing, setPlaying] = useState(!calm);
  return (
    <Stage compact={compact} playing={playing} onPlaying={setPlaying} slow={slow} onSlow={setSlow}>
      <Figure base={anim.base} moves={anim.moves} camera={anim.camera} scene={anim.scene} ground={anim.ground} view={anim.view ?? (boxing ? undefined : 'fit')} rest={anim.rest ?? (boxing ? undefined : 0.35)}
        speed={slow ? 2.6 : 1} playing={playing} start={calm ? peakAt(anim) : 0} onMove={onMove} label={label} boxing={boxing} mirror={mirror}
        hands={boxing ? 'glove' : handsOf(anim)} under={anim.under} work={work ?? anim.work} path={boxing && anim.moves.length === 1} />
    </Stage>
  );
}
