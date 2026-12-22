import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Figure from './Figure';
import type { ExAnim } from './exercises';

const reduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** El muñeco en su escenario, con pausa y cámara lenta. */
export default function FigureStage({ anim, label, compact = false, onMove, boxing, mirror }: {
  anim: ExAnim; label: string; compact?: boolean; onMove?: (i: number) => void;
  /** Golpes: con guantes y con el recorrido dibujado. */
  boxing?: boolean;
  mirror?: boolean;
}) {
  const { t } = useTranslation();
  const [slow, setSlow] = useState(false);
  const [playing, setPlaying] = useState(() => !reduced());
  return (
    <div className="fs-stage" data-compact={compact || undefined} data-boxing={boxing || undefined}>
      <Figure base={anim.base} moves={anim.moves} camera={anim.camera} scene={anim.scene} ground={anim.ground} view={anim.view ?? (boxing ? undefined : 'fit')} rest={anim.rest}
        speed={slow ? 2.6 : 1} playing={playing} onMove={onMove} label={label} boxing={boxing} path={boxing} mirror={mirror} />
      <button type="button" className="fs-play" aria-label={t(playing ? 'tm_pause' : 'tm_resume')} onClick={() => setPlaying((p) => !p)}>
        <i aria-hidden className={playing ? 'ri-pause-fill' : 'ri-play-fill'} />
      </button>
      <button type="button" className="fs-speed" aria-pressed={slow} onClick={() => setSlow((s) => !s)}>
        <i aria-hidden className="ri-slow-down-line" />{t('ap_tm_demo_slow')}
      </button>
    </div>
  );
}
