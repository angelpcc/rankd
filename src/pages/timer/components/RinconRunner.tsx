import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSpeech } from '../hooks/useSpeech';
import { useTimerEngine } from '../hooks/useTimerEngine';
import { activeCombos, comboSpeech, pickNext, type RinconCombo, type RinconConfig } from '../lib/rincon';
import { DEFAULT_BURST, type TimerConfig } from '../lib/session';
import { DoneFrame, RunFrame } from './TimerParts';

export interface RinconSummary {
  rounds: number;
  workSec: number;
  roundSec: number;
  combos: string[];
}

interface Props {
  config: RinconConfig;
  combos: RinconCombo[];
  muted: boolean;
  onToggleMute: () => void;
  onExit: () => void;
  onSave: (s: RinconSummary) => Promise<boolean>;
}

/** Temporizador con voz: canta una combinación cada pocos segundos. */
export default function RinconRunner({ config, combos, muted, onToggleMute, onExit, onSave }: Props) {
  const { t } = useTranslation();
  const engineCfg: TimerConfig = useMemo(() => ({
    rounds: config.rounds, roundSec: config.roundSec, restSec: config.restSec, prepSec: 10, warnSec: 10, burst: { ...DEFAULT_BURST, enabled: false }, combos: [],
  }), [config]);
  const engine = useTimerEngine(engineCfg, muted);
  const { state, start, reset } = engine;
  const speech = useSpeech(muted);

  const pool = useMemo(() => activeCombos(combos, config), [combos, config]);
  const poolRef = useRef(pool);
  useEffect(() => { poolRef.current = pool; }, [pool]);

  const [current, setCurrent] = useState<RinconCombo | null>(null);
  const prevIdRef = useRef<string | null>(null);
  const roundRef = useRef(0);
  const lastFireRef = useRef(-999);
  const announcedRef = useRef<RinconCombo[]>([]);

  // Arranca al entrar: venimos de pulsar "Empezar".
  useEffect(() => {
    start();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fire = useCallback((elapsed: number) => {
    const combo = pickNext(poolRef.current, prevIdRef.current);
    if (!combo) return;
    prevIdRef.current = combo.id;
    lastFireRef.current = elapsed;
    announcedRef.current.push(combo);
    setCurrent(combo);
    speech.speak(comboSpeech(combo, t));
  }, [speech, t]);

  // Canta al empezar cada asalto y cada `freqSec` dentro de él.
  useEffect(() => {
    if (state.status === 'done') { speech.stop(); return; }
    if (state.status !== 'running' || state.segType !== 'round') return;
    const elapsed = state.segDuration - state.segRemaining;
    if (state.round !== roundRef.current) {
      roundRef.current = state.round;
      fire(0);
      return;
    }
    if (elapsed - lastFireRef.current >= config.freqSec && state.segRemaining > 3) fire(elapsed);
  }, [state, config.freqSec, fire, speech]);

  const restart = () => {
    reset(); setCurrent(null);
    prevIdRef.current = null; roundRef.current = 0; lastFireRef.current = -999; announcedRef.current = [];
    setTimeout(start, 40);
  };

  if (state.status === 'done') {
    const tally = new Map<string, { combo: RinconCombo; n: number }>();
    announcedRef.current.forEach((c) => { const e = tally.get(c.id); if (e) e.n += 1; else tally.set(c.id, { combo: c, n: 1 }); });
    const list = [...tally.values()].sort((a, b) => b.n - a.n);
    return (
      <DoneFrame onAgain={restart} onExit={onExit}
        figs={[[config.rounds, t('tm_rounds')], [Math.max(1, Math.round((config.rounds * config.roundSec) / 60)), t('ap_tm_worked')], [announcedRef.current.length, t('ap_tm_called')]]}
        onSave={() => onSave({ rounds: config.rounds, workSec: config.rounds * config.roundSec, roundSec: config.roundSec, combos: list.map((x) => comboSpeech(x.combo, t)) })}
        detail={list.length > 0 && (
          <details className="ap-fold mt-3">
            <summary>{t('ap_tm_which')}</summary>
            <div className="ap-list">{list.map(({ combo, n }) => <p key={combo.id} className="flex justify-between gap-3 px-4 py-3 text-[15px]"><span>{comboSpeech(combo, t)}</span><b>×{n}</b></p>)}</div>
          </details>
        )} />
    );
  }

  const inRound = state.segType === 'round';
  return (
    <RunFrame engine={engine} rounds={config.rounds} muted={muted} onToggleMute={onToggleMute} onExit={onExit} onRestart={restart}
      combo={inRound && current ? comboSpeech(current, t) : null} comboHint={inRound && current ? undefined : t('ap_tm_listen')}
      warn={!speech.supported ? t('ap_tm_no_voice') : !speech.hasEsVoice ? t('tm_rc_no_es_voice') : undefined}
      extra={<button type="button" aria-label={t('tm_rc_skip_combo')} disabled={!inRound || state.status !== 'running'} onClick={() => fire(state.segDuration - state.segRemaining)}><i aria-hidden className="ri-skip-forward-line" /></button>} />
  );
}
