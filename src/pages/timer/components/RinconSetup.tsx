import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Item, Stepper } from '@/components/app/ui';
import { useSpeech } from '../hooks/useSpeech';
import { RINCON_LEVELS, RINCON_SPORTS, activeCombos, comboSpeech, rinconUid, type RinconCombo, type RinconConfig, type RinconPreset, type TimerMode } from '../lib/rincon';
import { shortOf, tokensOf } from './combos/strikes';
import './combos/combos.css';
import { fmt } from '../lib/session';
import RinconComboLibrary from './RinconComboLibrary';
import { FormatsSheet, SetupFrame, TimeStepper, type TimerTab } from './TimerParts';

interface Props {
  mode: TimerMode;
  onMode: (m: TimerTab) => void;
  config: RinconConfig;
  onConfig: (c: RinconConfig) => void;
  onStart: () => void;
  onBack: () => void;
  combos: RinconCombo[];
  /** Abre la pantalla de Combinaciones: vacía, o con una para cambiarla. */
  onBuild: (c?: RinconCombo) => void;
  onDeleteCustom: (id: string) => void;
  presets: RinconPreset[];
  onSavePreset: (p: RinconPreset) => void;
  onDeletePreset: (id: string) => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** Aficionados: Combinaciones tiene su pestaña arriba. */
  withCombos?: boolean;
}

/** Temporizador con voz: deporte, nivel, cuatro números y empezar. */
export default function RinconSetup(props: Props) {
  const { mode, onMode, config: saved, onConfig, onStart, onBack, combos, onBuild, onDeleteCustom, presets, onSavePreset, onDeletePreset, showToast, withCombos } = props;
  const { t } = useTranslation();
  const speech = useSpeech(false);
  const [sheet, setSheet] = useState<'combos' | 'formats' | null>(null);
  // Una combinación borrada no cuenta como elegida (puede seguir en un formato guardado).
  const config = useMemo(() => ({ ...saved, comboIds: saved.comboIds.filter((id) => combos.some((c) => c.id === id)) }), [saved, combos]);
  const patch = (p: Partial<RinconConfig>) => onConfig({ ...config, ...p });
  const pool = useMemo(() => activeCombos(combos, config), [combos, config]);

  return (
    <SetupFrame mode={mode} onMode={onMode} withCombos={withCombos} onBack={onBack} onStart={onStart} disabled={pool.length === 0} warn={pool.length === 0 ? t('ap_tm_rc_none') : undefined}
      total={10 + config.rounds * config.roundSec + (config.rounds - 1) * config.restSec}>
      {config.comboIds.length > 0 && pool.length > 0 ? (
        <div className="cb-chosen">
          <p>
            <strong>{pool.length === 1 ? tokensOf(pool[0]).map((x) => shortOf(x, t)).join('-') : t('ap_cb_chosen', { n: pool.length })}</strong>
            {pool.length === 1 ? comboSpeech(pool[0], t) : pool.slice(0, 4).map((c) => tokensOf(c).map((x) => shortOf(x, t)).join('-')).join(' · ')}
          </p>
          <button type="button" className="ap-icon" aria-label={t('ap_tm_rc_reset')} onClick={() => patch({ comboIds: [] })}><i aria-hidden className="ri-close-line" /></button>
        </div>
      ) : (
      <>
      <p className="ap-legend">{t('tm_rc_sport')}</p>
      <div className="ap-chips">{RINCON_SPORTS.map((s) => <button key={s} type="button" aria-pressed={config.sport === s} onClick={() => patch({ sport: s, comboIds: [] })}>{t(`tm_rc_sport_${s}`)}</button>)}</div>
      <p className="ap-legend mt-5">{t('tm_rc_level')}</p>
      <div className="ap-chips">{RINCON_LEVELS.map((l) => <button key={l} type="button" aria-pressed={config.level === l} onClick={() => patch({ level: l })}>{t(`tm_rc_level_${l}`)}</button>)}</div>
      </>
      )}

      <div className="space-y-2 mt-6">
        <Stepper label={t('tm_rounds')} value={config.rounds} min={1} max={20} onChange={(v) => patch({ rounds: Math.max(1, Math.round(v)) })} />
        <TimeStepper label={t('ap_tm_round')} value={config.roundSec} step={30} min={30} onChange={(v) => patch({ roundSec: v })} />
        <TimeStepper label={t('tm_rest_dur')} value={config.restSec} step={15} max={600} onChange={(v) => patch({ restSec: v })} />
        <Stepper label={t('ap_tm_rc_every')} unit="s" value={config.freqSec} step={5} min={5} max={60} onChange={(v) => patch({ freqSec: Math.max(5, Math.round(v)) })} />
      </div>

      <div className="ap-list mt-6">
        <Item icon="ri-list-check-2" label={t('ap_cb_which')} value={pool.length} onClick={() => setSheet('combos')} />
        {!withCombos && <Item icon="ri-boxing-line" label={t('ap_cb_make')} hint={t('ap_cb_make_hint')} onClick={() => onBuild()} />}
        <Item icon="ri-user-voice-line" label={t('ap_tm_rc_try')} hint={speech.supported ? undefined : t('ap_tm_no_voice')} disabled={!speech.supported || pool.length === 0} onClick={() => speech.speak(comboSpeech(pool[0], t))} />
        <Item icon="ri-bookmark-line" label={t('ap_tm_formats')} value={presets.length || undefined} onClick={() => setSheet('formats')} />
      </div>

      {sheet === 'combos' && (
        <RinconComboLibrary config={config} combos={combos.filter((c) => c.sport === config.sport)} active={pool} onSelect={(ids) => patch({ comboIds: ids })}
          onBuild={onBuild} onDeleteCustom={onDeleteCustom} onClose={() => setSheet(null)} />
      )}
      {sheet === 'formats' && (
        <FormatsSheet<RinconPreset> items={presets} summary={(p) => `${t(`tm_rc_sport_${p.sport}`)} · ${p.rounds} × ${fmt(p.roundSec)}`} current={`${t(`tm_rc_sport_${config.sport}`)} ${config.rounds} × ${fmt(config.roundSec)}`}
          onUse={({ id: _id, label: _label, ...cfg }) => { void _id; void _label; onConfig(cfg); }} onDelete={onDeletePreset} onClose={() => setSheet(null)}
          onSave={(label) => { onSavePreset({ ...config, id: rinconUid(), label }); showToast(t('ap_tm_format_saved')); }} />
      )}
    </SetupFrame>
  );
}
