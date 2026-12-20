import '@/pages/timer/timer.css';
import '../runner.css';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import BottomSheet from '@/components/base/BottomSheet';
import { Field } from '@/components/app/ui';
import { fmtDecimal } from '@/lib/formatNumber';
import { useWakeLock } from '@/pages/timer/hooks/useWakeLock';
import {
  clock, formatVarValue, protocolTotals, protocolVarsFor,
  type Protocol, type ProtocolRun, type ProtocolSegment, type RunDone,
} from '../lib/protocols';
import { activityKindCfg, paceLabel, paceToSec, todayISO } from '../lib/dayPlan';

interface Props {
  protocol: Protocol;
  saving: boolean;
  /** La última vez que se hizo esta misma sesión, si hay constancia. */
  ultima?: ProtocolRun | null;
  /** Cerrar sin guardar nada. */
  onExit: () => void;
  onFinish: (done: RunDone) => void;
}

type Beep = 'count' | 'change' | 'end';

/** Pitidos por Web Audio: tres cortos antes del cambio, uno largo al cambiar. */
function useBeep() {
  const ref = useRef<AudioContext | null>(null);
  return useCallback((kind: Beep) => {
    try {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      ref.current ??= new Ctor();
      const ctx = ref.current;
      if (ctx.state === 'suspended') void ctx.resume();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const dur = kind === 'count' ? 0.12 : 0.3;
      osc.frequency.value = kind === 'end' ? 880 : kind === 'change' ? 660 : 440;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(kind === 'count' ? 0.16 : 0.26, ctx.currentTime + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur + 0.02);
    } catch { /* el navegador puede bloquear el audio; la sesión se ve igual */ }
  }, []);
}

/** Distancia, repeticiones o libre: sin sensores no se puede cronometrar, espera a «Hecho». */
const isManual = (s: ProtocolSegment) => !!s.meters || !!s.reps || !(s.seconds > 0);
/** Tiempo que cuenta de un tramo: si es por tiempo, nunca más de lo previsto. */
const spentOn = (s: ProtocolSegment | undefined, elapsed: number) => (!s ? 0 : isManual(s) ? elapsed : Math.min(elapsed, s.seconds));
const num = (v: string) => { const n = parseFloat(v.replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : 0; };

/**
 * Una sesión por tramos, en vivo. Como el temporizador: el color de la
 * pantalla dice si toca trabajar o descansar, y lo grande es qué toca y cuánto
 * queda. Lo demás (todos los tramos, salir, corregir) está a un toque.
 */
export default function ProtocolPlayer({ protocol, saving, ultima, onExit, onFinish }: Props) {
  const { t } = useTranslation();
  const segs = protocol.segments;
  const n = segs.length;
  const cfg = activityKindCfg(protocol.kind);
  const vars = protocolVarsFor(protocol.kind);
  const totals = useMemo(() => protocolTotals(protocol), [protocol]);
  const beep = useBeep();
  const usesKm = cfg.fields.includes('distance_km');
  const usesMeters = cfg.fields.includes('meters');
  const usesPace = cfg.fields.includes('pace');

  const [index, setIndex] = useState(0);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [doneSeconds, setDoneSeconds] = useState(0);
  const [doneMeters, setDoneMeters] = useState(0);
  const [doneSet, setDoneSet] = useState<Set<number>>(() => new Set());
  /** Pantalla final. `back`: se puede volver a la sesión. */
  const [end, setEnd] = useState<{ completed: boolean; back: boolean } | null>(null);
  const [form, setForm] = useState({ min: '', dist: '', pace: '', hr: '', note: '' });
  const [sheet, setSheet] = useState<'all' | 'exit' | null>(null);

  // El reloj se mide contra la hora real: con el móvil ahorrando batería los
  // avisos llegan tarde, y sumando de 200 en 200 ms el tiempo se quedaría corto.
  const anchor = useRef(0);
  const base = useRef(0);
  const counted = useRef<number | null>(null);

  const seg = segs[index] as ProtocolSegment | undefined;
  const next = segs[index + 1] as ProtocolSegment | undefined;
  const manual = !!seg && isManual(seg);
  const left = Math.max(0, (seg?.seconds || 0) - elapsed);
  const spentHere = spentOn(seg, elapsed);
  const totalDone = Math.round(doneSeconds + spentHere);
  const started = running || elapsed > 0 || index > 0 || doneSeconds > 0;

  useWakeLock(running && !end);

  const reset = () => { base.current = 0; anchor.current = Date.now(); counted.current = null; setElapsed(0); };
  const start = () => { base.current = elapsed; anchor.current = Date.now(); setRunning(true); beep('change'); };
  const pause = () => { base.current += (Date.now() - anchor.current) / 1000; setRunning(false); };

  const openEnd = useCallback((seconds: number, meters: number, completed: boolean, back: boolean) => {
    setForm({
      min: seconds > 0 ? String(Math.max(1, Math.round(seconds / 60))) : '',
      dist: meters > 0 ? (usesKm ? fmtDecimal(meters / 1000, 2) : String(Math.round(meters))) : '',
      pace: '', hr: '', note: '',
    });
    setSheet(null);
    setEnd({ completed, back });
  }, [usesKm]);

  const advance = useCallback((auto: boolean) => {
    const cur = segs[index];
    if (!cur) return;
    const spent = Math.round(auto ? cur.seconds : spentOn(cur, elapsed));
    const meters = doneMeters + (cur.meters || 0);
    setDoneSeconds((s) => s + spent);
    setDoneMeters(meters);
    setDoneSet((h) => new Set(h).add(index));
    try { navigator.vibrate?.(index >= n - 1 ? [120, 80, 120] : 150); } catch { /* sin vibración */ }
    reset();
    if (index >= n - 1) {
      setRunning(false);
      beep('end');
      const total = doneSeconds + spent;
      openEnd(total < 30 ? totals.seconds : total, meters, true, false);
      return;
    }
    setIndex(index + 1);
    beep('change');
  }, [segs, index, n, elapsed, beep, doneSeconds, doneMeters, totals.seconds, openEnd]);

  /** Saltar a un tramo: lo hecho en este cuenta igual. */
  const goTo = (i: number) => {
    setSheet(null);
    if (i < 0 || i >= n) return;
    setDoneSeconds((s) => s + Math.round(spentHere));
    reset();
    setIndex(i);
  };
  /** Como en un reproductor de música: primero vuelve al principio del tramo. */
  const previous = () => goTo(elapsed > 3 || index === 0 ? index : index - 1);

  useEffect(() => {
    if (!running || end) return;
    const id = window.setInterval(() => {
      const now = base.current + (Date.now() - anchor.current) / 1000;
      setElapsed(now);
      const q = Math.ceil((seg?.seconds || 0) - now);
      if (!manual && q >= 1 && q <= 3 && counted.current !== q) { counted.current = q; beep('count'); }
    }, 200);
    return () => window.clearInterval(id);
  }, [running, end, manual, seg?.seconds, beep]);

  useEffect(() => {
    if (running && !end && seg && !manual && elapsed >= seg.seconds) advance(true);
  }, [elapsed, seg, running, end, manual, advance]);

  // En el ordenador: espacio para parar, flechas para cambiar de tramo.
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (sheet || end || tag === 'INPUT' || tag === 'TEXTAREA' || (tag === 'BUTTON' && e.code === 'Space')) return;
    if (e.code === 'Space') { e.preventDefault(); if (running) pause(); else start(); }
    else if (e.key === 'ArrowRight') advance(false);
    else if (e.key === 'ArrowLeft') previous();
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);

  const meters = (m: number) => (m >= 1000 ? `${fmtDecimal(m / 1000, 2)} km` : `${m} m`);
  const target = (s: ProtocolSegment) => (s.reps ? `${s.reps} ${t('mc_pt_reps')}` : s.meters ? meters(s.meters) : s.seconds > 0 ? clock(s.seconds) : t('mc_pt_free'));
  const nameOf = (s: ProtocolSegment) => s.label || t(s.rest ? 'mc_pt_rest_eyebrow' : cfg.labelKey);
  const values = (s: ProtocolSegment) => vars.filter((v) => s.values[v.id] !== undefined).map((v) => ({ id: v.id, label: t(v.labelKey), text: formatVarValue(v, s.values[v.id]!), unit: v.unit }));
  const line = (s: ProtocolSegment) => [target(s), ...values(s).map((v) => `${v.text}${v.unit ? ` ${v.unit}` : ''}`)].join(' · ');

  if (!seg) {
    return (
      <BottomSheet open onClose={onExit} title={protocol.name}><p className="ap-read pb-4">{t('mc_pt_empty_protocol')}</p></BottomSheet>
    );
  }

  // ── Final: lo medido viene puesto; corregirlo es opcional ──
  if (end) {
    const min = num(form.min);
    const dist = num(form.dist);
    const autoPace = usesPace && usesKm && min && dist ? paceLabel(Math.round((min * 60) / dist)) : '';
    // "Ya lo he hecho" sin duración prevista: no se sabe qué guardar, se pide.
    const ready = min > 0 || totalDone >= 30 || (end.completed && totals.seconds > 0);
    const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
    const save = () => {
      const pace = paceToSec(form.pace);
      const hr = parseInt(form.hr, 10);
      onFinish({
        secondsDone: min ? Math.round(min * 60) : totalDone >= 30 ? totalDone : totals.seconds,
        segmentsDone: end.completed ? n : doneSet.size,
        completed: end.completed,
        distanceMeters: Math.round(usesKm ? dist * 1000 : dist),
        ...(form.note.trim() ? { note: form.note.trim().slice(0, 300) } : {}),
        ...(pace > 0 ? { paceSecPerKm: pace } : {}),
        ...(hr > 30 && hr < 240 ? { avgHr: hr } : {}),
      });
    };
    return createPortal((
      <div className="ap rn rn-end">
        <main className="tm-done">
          <h1>{t(end.completed ? 'mc_pt_done_title' : 'mc_pt_exit_save')}</h1>
          <p className="ap-sub mt-2">{protocol.name}</p>
          {totalDone >= 30 && (
            <div className="ap-figs mt-5">
              <p className="ap-fig"><strong>{clock(totalDone)}</strong><span>{t('mc_pt_stat_time')}</span></p>
              <p className="ap-fig"><strong>{doneSet.size}<small>/{n}</small></strong><span>{t('mc_pt_stat_segments')}</span></p>
            </div>
          )}
          <div className="rn-two mt-5">
            <Field label={t('mc_pt_rv_minutes')}><input className="ap-input" inputMode="decimal" value={form.min} onChange={set('min')} /></Field>
            {(usesKm || usesMeters) && <Field label={t(usesKm ? 'ap_rn_km' : 'ap_rn_m')}><input className="ap-input" inputMode="decimal" value={form.dist} onChange={set('dist')} /></Field>}
          </div>
          <details className="ap-fold mt-4">
            <summary>{t('ap_more_data')}</summary>
            <div className="space-y-5 pt-2">
              <div className="rn-two">
                {usesPace && <Field label={t('ap_rn_pace')}><input className="ap-input" value={form.pace} placeholder={autoPace || '5:30'} onChange={set('pace')} /></Field>}
                <Field label={t('ap_rn_hr')}><input className="ap-input" inputMode="numeric" value={form.hr} placeholder="135" onChange={set('hr')} /></Field>
              </div>
              <Field label={t('mc_pt_rv_note')}><input className="ap-input" value={form.note} maxLength={300} placeholder={t('mc_pt_rv_note_ph')} onChange={set('note')} /></Field>
            </div>
          </details>
          <button type="button" className="rk-cta w-full mt-6" disabled={saving || !ready} onClick={save}>{t(saving ? 'mc_saving' : 'mc_pt_save_session')}</button>
          {!ready && <p className="ap-sub text-center mt-2">{t('mc_pt_rv_need_min')}</p>}
          <div className="rn-two mt-3">
            {end.back && <button type="button" className="rk-nav-btn" disabled={saving} onClick={() => setEnd(null)}>{t('ap_back')}</button>}
            <button type="button" className="rk-nav-btn" disabled={saving} onClick={onExit}>{t('mc_pt_discard_run')}</button>
          </div>
        </main>
      </div>
    ), document.body);
  }

  // ── En marcha ──
  const timedLeft = segs.slice(index).every((s) => !isManual(s)) ? segs.slice(index + 1).reduce((a, s) => a + s.seconds, 0) + left : null;
  const big = !manual ? clock(Math.ceil(left)) : seg.reps ? String(seg.reps) : seg.meters ? (seg.meters >= 1000 ? fmtDecimal(seg.meters / 1000, 2) : String(seg.meters)) : clock(elapsed);
  const under = !manual ? t('mc_pt_segment_of', { n: index + 1, total: n }) : seg.reps ? t('mc_pt_reps') : seg.meters ? (seg.meters >= 1000 ? 'km' : t('ap_rn_meters')) : t('mc_pt_free');
  const fill = (i: number) => (i === index ? (manual ? 0 : Math.min(1, elapsed / seg.seconds)) : doneSet.has(i) ? 1 : 0);
  const daysAgo = ultima ? Math.round((Date.parse(`${todayISO()}T12:00:00`) - Date.parse(`${ultima.runDate}T12:00:00`)) / 86400000) : 0;
  const askExit = () => { if (!started) { onExit(); return; } if (running) pause(); setSheet('exit'); };

  return createPortal((
    <>
      <div className="tm-run" data-phase={seg.rest ? 'rest' : 'round'} data-paused={!running || undefined} data-idle={!started || undefined}>
        <div className="tm-run-top">
          <button type="button" className="ap-icon" aria-label={t('mc_close')} onClick={askExit}><i aria-hidden className="ri-close-line" /></button>
          {started ? <p>{t(timedLeft !== null ? 'ap_tm_left' : 'ap_rn_so_far')}<strong>{clock(timedLeft ?? totalDone)}</strong></p> : <p>{t('mc_pt_totals', { n, time: clock(totals.seconds) })}</p>}
          <button type="button" className="ap-icon" aria-label={t('mc_pt_whole')} onClick={() => setSheet('all')}><i aria-hidden className="ri-list-check" /></button>
        </div>

        <div className="tm-run-mid">
          <p className="tm-of">{started && !running ? t('tm_paused') : seg.stage || (manual ? t('mc_pt_segment_of', { n: index + 1, total: n }) : '')}</p>
          <p className="tm-phase">{nameOf(seg)}</p>
          <p className="tm-clock" role="timer" data-long={big.length > 5 || undefined} data-last={(running && !manual && left <= 3) || undefined}>{big}</p>
          <p className="tm-of">{under}{manual && (seg.reps || seg.meters) ? ` · ${clock(elapsed)}` : ''}</p>
          {values(seg).length > 0 && <div className="rn-vals">{values(seg).map((v) => <p key={v.id}><strong>{v.text}{v.unit && <small>{v.unit}</small>}</strong>{v.label}</p>)}</div>}
          {seg.note && !seg.rest && <p className="rn-note">{seg.note}</p>}
          {!started && ultima && <p className="rn-note">{t('mc_lp_last')}: {daysAgo <= 0 ? t('mc_str_today') : daysAgo === 1 ? t('mc_str_yesterday') : t('mc_str_days_ago', { n: daysAgo })}, {ultima.completed ? t('mc_pt_last_full') : t('mc_pt_last_cut', { done: clock(ultima.secondsDone), total: clock(totals.seconds) })}</p>}
        </div>

        <p className="rn-next">{next ? <>{t('ap_rn_next')} <b>{nameOf(next)}</b> · {line(next)}</> : t('mc_pt_last_segment')}</p>
        <div className="tm-line" aria-hidden style={n > 20 ? { gap: 2 } : undefined}>
          {segs.map((s, i) => <span key={s.id} style={{ flexGrow: Math.max(s.seconds || 60, 20) }}><i style={{ width: `${fill(i) * 100}%` }} /></span>)}
        </div>

        {!started ? (
          <div className="rn-start">
            <button type="button" className="rk-cta w-full" onClick={start}>{t('mc_pt_start')}</button>
            <button type="button" className="rk-nav-btn w-full" onClick={() => openEnd(totals.seconds, totals.meters, true, true)}>{t('ap_ac_by_hand')}</button>
          </div>
        ) : manual && running ? (
          <div className="tm-ctrl">
            <button type="button" aria-label={t('mc_pt_prev')} onClick={previous}><i aria-hidden className="ri-skip-back-fill" /></button>
            <button type="button" className="tm-main rn-done-btn" onClick={() => advance(false)}><i aria-hidden className="ri-check-line" />{t('mc_pt_done_segment')}</button>
            <button type="button" aria-label={t('mc_pt_pause')} onClick={pause}><i aria-hidden className="ri-pause-fill" /></button>
          </div>
        ) : (
          <div className="tm-ctrl">
            <button type="button" aria-label={t('mc_pt_prev')} onClick={previous}><i aria-hidden className="ri-skip-back-fill" /></button>
            <button type="button" className="tm-main" aria-label={t(running ? 'mc_pt_pause' : 'mc_pt_resume')} onClick={running ? pause : start}><i aria-hidden className={running ? 'ri-pause-fill' : 'ri-play-fill'} /></button>
            <button type="button" aria-label={t('mc_pt_skip')} onClick={() => advance(false)}><i aria-hidden className="ri-skip-forward-fill" /></button>
          </div>
        )}
      </div>

      <BottomSheet open={sheet === 'all'} onClose={() => setSheet(null)} title={protocol.name}>
        <p className="ap-sub mb-3">{[t('mc_pt_totals', { n, time: clock(totals.seconds) }), t('mc_pt_tap_to_jump')].join('. ')}</p>
        <div className="ap-list ap-list--raised">
          {segs.map((s, i) => (
            <button key={s.id} type="button" className="ap-item" aria-current={i === index || undefined} onClick={() => goTo(i)}>
              <b className="rn-n">{doneSet.has(i) ? <i aria-hidden className="ri-check-line" /> : i + 1}</b>
              <span className="ap-item-text"><span style={i === index ? { fontWeight: 700 } : undefined}>{nameOf(s)}</span><small>{[line(s), s.note].filter(Boolean).join(' · ')}</small></span>
            </button>
          ))}
        </div>
      </BottomSheet>

      <BottomSheet open={sheet === 'exit'} onClose={() => setSheet(null)} title={t('mc_pt_exit_title')}
        footer={(
          <div className="space-y-2">
            <button type="button" className="rk-cta w-full" onClick={() => openEnd(totalDone, doneMeters, false, true)}>{t('mc_pt_exit_save')}</button>
            <button type="button" className="rk-nav-btn w-full" onClick={onExit}>{t('mc_pt_exit_discard')}</button>
          </div>
        )}>
        <p className="ap-read">{t('ap_rn_exit_pt', { time: clock(totalDone), n: doneSet.size, total: n })}</p>
      </BottomSheet>
    </>
  ), document.body);
}
