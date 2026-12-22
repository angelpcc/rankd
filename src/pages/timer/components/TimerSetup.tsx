import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Item, Stepper, SwitchRow } from '@/components/app/ui';
import BottomSheet from '@/components/base/BottomSheet';
import { boxingSummary, type BoxingSession } from '@/pages/mi-esquina/lib/boxing';
import { FACTORY_PRESETS, fmt, totalSessionSeconds, uid, type CustomCombo, type Discipline, type Preset, type TimerConfig } from '../lib/session';
import type { TimerMode } from '../lib/rincon';
import { timerSounds } from '../lib/sounds';
import CombosLibrary from './CombosLibrary';
import { FormatsSheet, SetupFrame, TimeStepper, type TimerTab } from './TimerParts';
import '@/pages/mi-esquina/fuerza.css';

interface Props {
  mode: TimerMode;
  onMode: (m: TimerTab) => void;
  withCombos?: boolean;
  config: TimerConfig;
  onConfig: (next: TimerConfig) => void;
  onStart: () => void;
  onBack: () => void;
  /** Entreno que llega ya preparado desde la Agenda. */
  loaded: BoxingSession | null;
  discipline?: Discipline;
  presets: Preset[];
  onSavePreset: (p: Preset) => void;
  onDeletePreset: (id: string) => void;
  customCombos: CustomCombo[];
  onSaveCustom: (c: CustomCombo) => void;
  onDeleteCustom: (id: string) => void;
  onAdvisor: () => Promise<boolean>;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

const WARN_OPTIONS = [0, 5, 10, 15];
const FACTORY_KEYS = ['ap_tm_p_amateur', 'ap_tm_p_pro', 'ap_tm_p_mma', 'ap_tm_p_muay', 'ap_tm_p_bag'];

/** Temporizador normal: formato, tres números y empezar. Lo demás, en hojas. */
export default function TimerSetup(props: Props) {
  const { mode, onMode, withCombos, config, onConfig, onStart, onBack, loaded, discipline, presets, onSavePreset, onDeletePreset, customCombos, onSaveCustom, onDeleteCustom, onAdvisor, showToast } = props;
  const { t } = useTranslation();
  const [sheet, setSheet] = useState<'combos' | 'burst' | 'sound' | 'formats' | null>(null);
  // null = sin probar. true/false = el navegador deja sonar o lo bloquea.
  const [soundOk, setSoundOk] = useState<boolean | null>(null);

  const patch = (p: Partial<TimerConfig>) => onConfig({ ...config, ...p });
  const burst = (p: Partial<TimerConfig['burst']>) => patch({ burst: { ...config.burst, ...p } });
  const use = (p: Pick<Preset, 'rounds' | 'roundSec' | 'restSec' | 'warnSec' | 'burst'>) =>
    patch({ rounds: p.rounds, roundSec: p.roundSec, restSec: p.restSec, warnSec: p.warnSec, burst: { ...p.burst }, combos: config.combos.slice(0, p.rounds) });
  const same = (p: Pick<Preset, 'rounds' | 'roundSec' | 'restSec' | 'burst'>) => p.rounds === config.rounds && p.roundSec === config.roundSec && p.restSec === config.restSec && p.burst.enabled === config.burst.enabled;
  const combos = config.combos.slice(0, config.rounds).filter(Boolean).length;
  const line = (p: Pick<Preset, 'rounds' | 'roundSec' | 'restSec'>) => `${p.rounds} × ${fmt(p.roundSec)} · ${t('tm_rest_dur').toLowerCase()} ${fmt(p.restSec)}`;

  return (
    <SetupFrame mode={mode} onMode={onMode} withCombos={withCombos} onBack={onBack} total={totalSessionSeconds(config)} onStart={onStart}>
      {loaded ? (
        <div className="ap-list mt-4">
          <div className="st-done"><p>{loaded.name}</p><span>{[boxingSummary(loaded), loaded.warmupMin > 0 && t('tm_bx_warmup', { n: loaded.warmupMin }), loaded.cooldownMin > 0 && t('tm_bx_cooldown', { n: loaded.cooldownMin })].filter(Boolean).join(' · ')}</span></div>
          {loaded.script.length > 0 && (
            <details className="ap-fold px-4">
              <summary>{t('ap_tm_script')}</summary>
              <ol className="pb-4 space-y-3">{loaded.script.map((r) => <li key={r.round} className="text-[15px] leading-snug"><b>{r.round}. {r.title}</b>{r.work && <span className="block text-zinc-400 mt-0.5">{r.work}</span>}</li>)}</ol>
            </details>
          )}
        </div>
      ) : (
        <div className="ap-chips ap-chips--row mt-4" role="group" aria-label={t('tm_presets')}>
          {presets.map((p) => <button key={p.id} type="button" aria-pressed={same(p)} onClick={() => use(p)}>{p.label}</button>)}
          {FACTORY_PRESETS.map((p, i) => <button key={p.label} type="button" aria-pressed={same(p)} onClick={() => use(p)}>{t(FACTORY_KEYS[i], p.label)}</button>)}
        </div>
      )}

      <div className="space-y-2 mt-5">
        <Stepper label={t('tm_rounds')} value={config.rounds} min={1} max={30} onChange={(v) => patch({ rounds: Math.max(1, Math.round(v)) })} />
        <TimeStepper label={t('ap_tm_round')} value={config.roundSec} step={30} min={10} onChange={(v) => patch({ roundSec: v })} />
        <TimeStepper label={t('tm_rest_dur')} value={config.restSec} step={15} max={600} onChange={(v) => patch({ restSec: v })} />
      </div>

      <div className="ap-list mt-6">
        <Item icon="ri-boxing-line" label={t('ap_tm_combos')} value={combos ? t('ap_tm_n_of', { n: combos, total: config.rounds }) : t('ap_tm_none')} onClick={() => setSheet('combos')} />
        <Item icon="ri-flashlight-line" label={t('tm_burst_title')} value={config.burst.enabled ? t('ap_tm_per_round', { n: config.burst.count }) : t('ap_tm_no')} onClick={() => setSheet('burst')} />
        <Item icon="ri-volume-up-line" label={t('ap_tm_sound')} value={config.warnSec ? `${config.warnSec} s` : t('tm_off')} onClick={() => setSheet('sound')} />
        <Item icon="ri-bookmark-line" label={t('ap_tm_formats')} value={presets.length || undefined} onClick={() => setSheet('formats')} />
      </div>

      {sheet === 'combos' && (
        <CombosLibrary rounds={config.rounds} value={config.combos} onChange={(c) => patch({ combos: c })} defaultDiscipline={discipline} customCombos={customCombos}
          onSaveCustom={onSaveCustom} onDeleteCustom={onDeleteCustom} onAdvisor={onAdvisor} onClose={() => setSheet(null)} />
      )}
      {sheet === 'burst' && (
        <BottomSheet open onClose={() => setSheet(null)} title={t('tm_burst_title')} footer={<button type="button" className="rk-cta w-full" onClick={() => setSheet(null)}>{t('ap_tm_done')}</button>}>
          <SwitchRow label={t('ap_tm_burst_on')} hint={t('ap_tm_burst_hint')} on={config.burst.enabled} onChange={(v) => burst({ enabled: v })} />
          {config.burst.enabled && (
            <div className="space-y-5 mt-5">
              <div className="space-y-2">
                <Stepper label={t('ap_tm_burst_n')} value={config.burst.count} min={1} max={20} onChange={(v) => burst({ count: Math.max(1, Math.round(v)) })} />
                <Stepper label={t('ap_tm_burst_s')} unit="s" value={config.burst.durationSec} step={5} min={5} max={60} onChange={(v) => burst({ durationSec: Math.max(3, Math.round(v)) })} />
              </div>
              <div>
                <p className="ap-legend">{t('tm_burst_mode')}</p>
                <div className="ap-chips">
                  <button type="button" aria-pressed={config.burst.mode === 'random'} onClick={() => burst({ mode: 'random' })}>{t('ap_tm_burst_random')}</button>
                  <button type="button" aria-pressed={config.burst.mode === 'fixed'} onClick={() => burst({ mode: 'fixed' })}>{t('ap_tm_burst_fixed')}</button>
                </div>
              </div>
            </div>
          )}
        </BottomSheet>
      )}
      {sheet === 'sound' && (
        <BottomSheet open onClose={() => setSheet(null)} title={t('ap_tm_sound')} footer={<button type="button" className="rk-cta w-full" onClick={() => setSheet(null)}>{t('ap_tm_done')}</button>}>
          <p className="ap-legend">{t('ap_tm_warn')}</p>
          <div className="ap-chips">{WARN_OPTIONS.map((w) => <button key={w} type="button" aria-pressed={config.warnSec === w} onClick={() => patch({ warnSec: w })}>{w === 0 ? t('tm_off') : `${w} s`}</button>)}</div>
          <p className="ap-legend mt-6">{t('tm_sound_test_btn')}</p>
          <div className="tm-tests">
            {([['start', 'ri-notification-3-line', 'ap_tm_snd_start'], ['ten', 'ri-hand', 'ap_tm_snd_ten'], ['end', 'ri-notification-3-fill', 'ap_tm_snd_end']] as const).map(([k, icon, label]) => (
              <button key={k} type="button" onClick={async () => setSoundOk(await timerSounds.test(k))}><i aria-hidden className={icon} />{t(label)}</button>
            ))}
          </div>
          <p className="ap-sub mt-2" role="status">{soundOk === null ? t('tm_sound_hint') : soundOk ? t('tm_sound_ok') : t('tm_sound_blocked')}</p>
        </BottomSheet>
      )}
      {sheet === 'formats' && (
        <FormatsSheet<Preset> items={presets} summary={line} current={`${config.rounds} × ${fmt(config.roundSec)}`} onUse={use} onDelete={onDeletePreset} onClose={() => setSheet(null)}
          onSave={(label) => { onSavePreset({ id: uid(), label, rounds: config.rounds, roundSec: config.roundSec, restSec: config.restSec, warnSec: config.warnSec, burst: { ...config.burst } }); showToast(t('ap_tm_format_saved')); }} />
      )}
    </SetupFrame>
  );
}
