import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Item, Stepper } from '@/components/app/ui';
import { useSpeech } from '../hooks/useSpeech';
import { RINCON_LEVELS, RINCON_SPORTS, activeCombos, comboSpeech, rinconUid, type RinconCombo, type RinconConfig, type RinconPreset, type TimerMode } from '../lib/rincon';
import { fmt } from '../lib/session';
import RinconComboLibrary from './RinconComboLibrary';
import { FormatsSheet, SetupFrame, TimeStepper } from './TimerParts';

interface Props {
  mode: TimerMode;
  onMode: (m: TimerMode) => void;
  config: RinconConfig;
  onConfig: (c: RinconConfig) => void;
  onStart: () => void;
  onBack: () => void;
  combos: RinconCombo[];
  onSaveCustom: (c: RinconCombo) => void;
  onUpdateCustom: (c: RinconCombo) => void;
  onDeleteCustom: (id: string) => void;
  presets: RinconPreset[];
  onSavePreset: (p: RinconPreset) => void;
  onDeletePreset: (id: string) => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** Aficionados: el muñeco enseña cada combinación. */
  demo?: boolean;
}

/** Temporizador con voz: deporte, nivel, cuatro números y empezar. */
export default function RinconSetup(props: Props) {
  const { mode, onMode, config, onConfig, onStart, onBack, combos, onSaveCustom, onUpdateCustom, onDeleteCustom, presets, onSavePreset, onDeletePreset, showToast, demo } = props;
  const { t } = useTranslation();
  const speech = useSpeech(false);
  const [sheet, setSheet] = useState<'combos' | 'formats' | null>(null);
  const patch = (p: Partial<RinconConfig>) => onConfig({ ...config, ...p });
  const pool = useMemo(() => activeCombos(combos, config), [combos, config]);

  return (
    <SetupFrame mode={mode} onMode={onMode} onBack={onBack} onStart={onStart} disabled={pool.length === 0} warn={pool.length === 0 ? t('ap_tm_rc_none') : undefined}
      total={10 + config.rounds * config.roundSec + (config.rounds - 1) * config.restSec}>
      <p className="ap-sub mt-4">{t('ap_tm_rc_sub')}</p>

      <p className="ap-legend mt-5">{t('tm_rc_sport')}</p>
      <div className="ap-chips">{RINCON_SPORTS.map((s) => <button key={s} type="button" aria-pressed={config.sport === s} onClick={() => patch({ sport: s, comboIds: [] })}>{t(`tm_rc_sport_${s}`)}</button>)}</div>
      <p className="ap-legend mt-5">{t('tm_rc_level')}</p>
      <div className="ap-chips">{RINCON_LEVELS.map((l) => <button key={l} type="button" aria-pressed={config.level === l} onClick={() => patch({ level: l })}>{t(`tm_rc_level_${l}`)}</button>)}</div>

      <div className="space-y-2 mt-6">
        <Stepper label={t('tm_rounds')} value={config.rounds} min={1} max={20} onChange={(v) => patch({ rounds: Math.max(1, Math.round(v)) })} />
        <TimeStepper label={t('ap_tm_round')} value={config.roundSec} step={30} min={30} onChange={(v) => patch({ roundSec: v })} />
        <TimeStepper label={t('tm_rest_dur')} value={config.restSec} step={15} max={600} onChange={(v) => patch({ restSec: v })} />
        <Stepper label={t('ap_tm_rc_every')} unit="s" value={config.freqSec} step={5} min={5} max={60} onChange={(v) => patch({ freqSec: Math.max(5, Math.round(v)) })} />
      </div>

      <div className="ap-list mt-6">
        <Item icon="ri-list-check-2" label={t('ap_tm_combos')} value={pool.length} onClick={() => setSheet('combos')} />
        <Item icon="ri-user-voice-line" label={t('ap_tm_rc_try')} hint={speech.supported ? undefined : t('ap_tm_no_voice')} disabled={!speech.supported || pool.length === 0} onClick={() => speech.speak(comboSpeech(pool[0], t))} />
        <Item icon="ri-bookmark-line" label={t('ap_tm_formats')} value={presets.length || undefined} onClick={() => setSheet('formats')} />
      </div>

      {sheet === 'combos' && (
        <RinconComboLibrary config={config} combos={combos.filter((c) => c.sport === config.sport)} active={pool} onSelect={(ids) => patch({ comboIds: ids })}
          onSaveCustom={onSaveCustom} onUpdateCustom={onUpdateCustom} onDeleteCustom={onDeleteCustom} onClose={() => setSheet(null)} demo={demo} />
      )}
      {sheet === 'formats' && (
        <FormatsSheet<RinconPreset> items={presets} summary={(p) => `${t(`tm_rc_sport_${p.sport}`)} · ${p.rounds} × ${fmt(p.roundSec)}`} current={`${t(`tm_rc_sport_${config.sport}`)} ${config.rounds} × ${fmt(config.roundSec)}`}
          onUse={({ id: _id, label: _label, ...cfg }) => { void _id; void _label; onConfig(cfg); }} onDelete={onDeletePreset} onClose={() => setSheet(null)}
          onSave={(label) => { onSavePreset({ ...config, id: rinconUid(), label }); showToast(t('ap_tm_format_saved')); }} />
      )}
    </SetupFrame>
  );
}
