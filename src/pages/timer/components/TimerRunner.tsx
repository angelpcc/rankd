import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useTimerEngine } from '../hooks/useTimerEngine';
import { roundComboParts } from '../lib/combos';
import { totalWorkSeconds, type TimerConfig } from '../lib/session';
import { DoneFrame, RunFrame } from './TimerParts';

interface Props {
  config: TimerConfig;
  muted: boolean;
  onToggleMute: () => void;
  onExit: () => void;
  onSave: () => Promise<boolean>;
}

/** Temporizador normal en marcha. */
export default function TimerRunner({ config, muted, onToggleMute, onExit, onSave }: Props) {
  const { t } = useTranslation();
  const engine = useTimerEngine(config, muted);
  const { state, schedule, start, reset } = engine;

  // Arranca al entrar: venimos de pulsar "Empezar".
  useEffect(() => {
    start();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const restart = () => { reset(); setTimeout(start, 40); };

  if (state.status === 'done') {
    const bursts = schedule.reduce((a, s) => a + s.bursts.length, 0);
    return (
      <DoneFrame onSave={onSave} onAgain={restart} onExit={onExit}
        figs={[[config.rounds, t('tm_rounds')], [Math.max(1, Math.round(totalWorkSeconds(config) / 60)), t('ap_tm_worked')], ...(bursts ? [[bursts, t('tm_burst_title')] as [number, string]] : [])]} />
    );
  }

  // En el descanso se enseña lo que viene, para ir preparándolo.
  const next = state.segType !== 'round';
  const index = state.segType === 'round' ? state.round - 1 : state.segType === 'rest' ? state.round : 0;
  const parts = roundComboParts(config.combos[index] ?? null);
  const combo = parts.text || parts.moves.map((m) => t(`tm_move_${m}`, m)).join(', ');

  return (
    <RunFrame engine={engine} rounds={config.rounds} muted={muted} onToggleMute={onToggleMute} onExit={onExit} onRestart={restart}
      combo={combo || null} comboHint={combo && next ? t('ap_tm_up_next') : undefined} />
  );
}
