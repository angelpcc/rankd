import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Field, ScreenHead, Switch } from '@/components/app/ui';
import BottomSheet from '@/components/base/BottomSheet';
import type { useTimerEngine } from '../hooks/useTimerEngine';
import { useWakeLock } from '../hooks/useWakeLock';
import { fmt } from '../lib/session';
import type { TimerMode } from '../lib/rincon';
import '../timer.css';

// Lo que comparten los dos modos del temporizador: preparar, en marcha y fin.

/** "2:30", "2.30" o "3" (minutos) → segundos. */
function toSec(raw: string): number | null {
  const m = raw.trim().match(/^(\d{1,3})(?:[:.,](\d{1,2}))?$/);
  if (!m) return null;
  return Number(m[1]) * 60 + (m[2] ? Number(m[2]) : 0);
}

/** Tiempo en m:ss con − y +. También se puede escribir. */
export function TimeStepper({ label, value, onChange, step, min = 0, max = 3600 }: {
  label: string; value: number; onChange: (sec: number) => void; step: number; min?: number; max?: number;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const set = (v: number) => onChange(Math.min(max, Math.max(min, v)));
  // De 2:15 se pasa a 2:30 y no a 2:45: los botones caen siempre en el paso.
  const down = () => set(Math.ceil(value / step) * step - step);
  const up = () => set(Math.floor(value / step) * step + step);
  return (
    <div className="ap-stepper" role="group" aria-label={label}>
      <span>{label}</span>
      <button type="button" aria-label={`− ${fmt(step)}`} disabled={value <= min} onClick={down}><i aria-hidden className="ri-subtract-line" /></button>
      <label>
        <input inputMode="text" aria-label={label} value={draft ?? fmt(value)} onFocus={(e) => { const el = e.target; setDraft(fmt(value)); requestAnimationFrame(() => el.select()); }}
          onChange={(e) => { const raw = e.target.value.replace(/[^\d:.,]/g, '').slice(0, 6); setDraft(raw); const s = toSec(raw); if (s !== null && s >= min && s <= max) onChange(s); }}
          onBlur={() => { const s = draft === null ? null : toSec(draft); if (s !== null) set(s); setDraft(null); }} />
      </label>
      <button type="button" aria-label={`+ ${fmt(step)}`} disabled={value >= max} onClick={up}><i aria-hidden className="ri-add-line" /></button>
    </div>
  );
}

/** Las pestañas de arriba. Combinaciones, solo para aficionados: quien compite la tiene dentro de "Con voz". */
export type TimerTab = TimerMode | 'combos';
export function TimerTabs({ value, onChange, withCombos }: { value: TimerTab; onChange: (m: TimerTab) => void; withCombos?: boolean }) {
  const { t } = useTranslation();
  return (
    <Switch<TimerTab> label={t('ap_tm_title')} value={value} onChange={onChange}
      items={[{ id: 'classic', label: t('ap_tm_normal') }, { id: 'rincon', label: t('ap_tm_voice') }, ...(withCombos ? [{ id: 'combos' as const, label: t('ap_tm_combos') }] : [])]} />
  );
}

/** Preparar la sesión: modo arriba, ajustes en medio y empezar abajo. */
export function SetupFrame({ mode, onMode, withCombos, onBack, total, warn, disabled, onStart, children }: {
  mode: TimerMode; onMode: (m: TimerTab) => void; withCombos?: boolean; onBack: () => void; total: number; warn?: string; disabled?: boolean; onStart: () => void; children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="ap tm">
      <main className="ap-main">
        <ScreenHead title={t('ap_tm_title')} onBack={onBack} />
        <TimerTabs value={mode} onChange={onMode} withCombos={withCombos} />
        {children}
      </main>
      <div className="tm-start" data-bottom-bar>
        <div>
          <p>{warn ?? <>{t('tm_summary_total')}<strong>{fmt(total)}</strong></>}</p>
          <button type="button" className="rk-cta" disabled={disabled} onClick={onStart}>{t('tm_start_short')}</button>
        </div>
      </div>
    </div>
  );
}

/** Formatos guardados: usar uno, borrarlo o guardar el de ahora. */
export function FormatsSheet<P extends { id: string; label: string }>({ items, summary, current, onUse, onDelete, onSave, onClose }: {
  items: P[]; summary: (p: P) => string; current: string; onUse: (p: P) => void; onDelete: (id: string) => void; onSave: (name: string) => void; onClose: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState('');
  return (
    <BottomSheet open onClose={onClose} title={t('ap_tm_formats')}
      footer={<button type="button" className="rk-cta w-full" onClick={() => { onSave(name.trim() || current); onClose(); }}>{t('ap_tm_save_current')}</button>}>
      {items.length > 0 && (
        <div className="ap-list ap-list--raised mb-5">
          {items.map((p) => (
            <div key={p.id} className="tm-row">
              <button type="button" onClick={() => { onUse(p); onClose(); }}><span>{p.label}<small>{summary(p)}</small></span></button>
              <button type="button" className="ap-icon" aria-label={`${t('ap_delete')}: ${p.label}`} onClick={() => onDelete(p.id)}><i aria-hidden className="ri-delete-bin-line" /></button>
            </div>
          ))}
        </div>
      )}
      <Field label={t('ap_tm_format_name')}><input className="ap-input" value={name} maxLength={40} placeholder={current} onChange={(e) => setName(e.target.value)} /></Field>
    </BottomSheet>
  );
}

/**
 * La sesión en marcha. Se lee a tres metros: el color de toda la pantalla dice
 * la fase, el anillo se vacía con el tiempo del asalto y el reloj va en grande.
 */
export function RunFrame({ engine, rounds, muted, onToggleMute, onExit, onRestart, combo, comboHint, warn, extra }: {
  engine: ReturnType<typeof useTimerEngine>; rounds: number; muted: boolean; onToggleMute: () => void; onExit: () => void; onRestart: () => void;
  combo?: string | null; comboHint?: string; warn?: string; extra?: ReactNode;
}) {
  const { t } = useTranslation();
  const { state, schedule, pause, resume, skipRest } = engine;
  const running = state.status === 'running';
  const { supported } = useWakeLock(running);
  const burst = state.inBurst && state.segType === 'round';
  const total = schedule.reduce((a, s) => a + s.durationSec, 0);
  const left = Math.ceil(Math.max(0, total - state.elapsedTotal));
  const round = state.segType === 'rest' ? state.round + 1 : Math.max(1, state.round);
  const phase = !running ? t('tm_paused') : burst ? t('tm_phase_burst') : t(state.segType === 'prep' ? 'tm_phase_prep' : state.segType === 'rest' ? 'tm_phase_rest' : 'tm_phase_round');
  const last = running && state.segType === 'round' && state.segRemaining <= 10 && state.segRemaining > 0;
  // Lo que queda de la fase, de 1 a 0: el anillo se vacía.
  const share = state.segDuration > 0 ? Math.max(0, Math.min(1, state.segRemaining / state.segDuration)) : 1;
  const leave = () => { if (state.elapsedTotal < 15 || window.confirm(t('ap_tm_confirm_exit'))) onExit(); };

  return (
    <div className="tm-run" data-phase={burst ? 'burst' : state.segType} data-paused={!running || undefined} data-last={last || undefined}>
      <div className="tm-run-top">
        <button type="button" className="ap-icon" aria-label={t('tm_exit')} onClick={leave}><i aria-hidden className="ri-close-line" /></button>
        <p>{t('ap_tm_left')}<strong>{fmt(left)}</strong></p>
        <button type="button" className="ap-icon" aria-label={t(muted ? 'tm_unmute' : 'tm_mute')} aria-pressed={muted} onClick={onToggleMute}><i aria-hidden className={muted ? 'ri-volume-mute-line' : 'ri-volume-up-line'} /></button>
      </div>
      {(warn || !supported) && <p className="tm-warn">{warn ?? t('ap_tm_no_wake')}</p>}

      <div className="tm-run-mid">
        <div className="tm-dial">
          <svg viewBox="0 0 200 200" aria-hidden>
            <circle className="tm-dial-ticks" cx="100" cy="100" r="80" pathLength="60" />
            <circle className="tm-dial-track" cx="100" cy="100" r="92" />
            <circle className="tm-dial-arc" cx="100" cy="100" r="92" pathLength="100" style={{ strokeDashoffset: 100 - share * 100 }} />
          </svg>
          <div className="tm-dial-in">
            <p className="tm-phase">{phase}</p>
            <p className="tm-clock" role="timer">{fmt(state.segRemaining)}</p>
            <p className="tm-of">{t('tm_round_of', { n: round, total: rounds })}</p>
          </div>
        </div>
        {(combo || comboHint) && <div className="tm-combo" aria-live="polite">{combo && <p>{combo}</p>}{comboHint && <small>{comboHint}</small>}</div>}
      </div>

      <div className="tm-line" aria-hidden>
        {schedule.filter((s) => s.type === 'round').map((s) => {
          const f = Math.max(0, Math.min(1, (state.elapsedTotal - s.startAt) / s.durationSec));
          return <span key={s.round} data-now={(f > 0 && f < 1) || undefined}><i style={{ width: `${f * 100}%` }} /></span>;
        })}
      </div>
      <div className="tm-ctrl">
        <button type="button" aria-label={t('tm_reset')} onClick={onRestart}><i aria-hidden className="ri-restart-line" /></button>
        <button type="button" className="tm-main" aria-label={t(running ? 'tm_pause' : 'tm_resume')} onClick={running ? pause : resume}><i aria-hidden className={running ? 'ri-pause-fill' : 'ri-play-fill'} /></button>
        {extra ?? <button type="button" aria-label={t('ap_tm_skip')} disabled={!running || state.segType === 'round'} onClick={skipRest}><i aria-hidden className="ri-skip-forward-line" /></button>}
      </div>
    </div>
  );
}

/** Fin: cuánto has hecho y guardarlo en Actividad. */
export function DoneFrame({ figs, detail, onSave, onAgain, onExit }: {
  figs: [string | number, string][]; detail?: ReactNode; onSave: () => Promise<boolean>; onAgain: () => void; onExit: () => void;
}) {
  const { t } = useTranslation();
  const [state, setState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const save = async () => { if (state !== 'idle') return; setState('saving'); setState((await onSave()) ? 'saved' : 'idle'); };
  return (
    <div className="ap tm">
      <main className="tm-done">
        <h1>{t('tm_done_title')}</h1>
        <div className="ap-figs mt-5">{figs.map(([v, l]) => <p key={l} className="ap-fig"><strong>{v}</strong><span>{l}</span></p>)}</div>
        {detail}
        {state === 'saved'
          ? <p className="ap-note mt-6" data-ok><i aria-hidden className="ri-checkbox-circle-fill" />{t('ap_tm_saved')}</p>
          : <button type="button" className="rk-cta w-full mt-6" disabled={state === 'saving'} onClick={save}>{state === 'saving' ? t('mc_saving') : t('ap_tm_save')}</button>}
        <div className="grid grid-cols-2 gap-2 mt-3">
          <button type="button" className="rk-nav-btn" onClick={onAgain}>{t('ap_tm_again')}</button>
          <button type="button" className="rk-nav-btn" onClick={onExit}>{t('tm_exit')}</button>
        </div>
      </main>
    </div>
  );
}
