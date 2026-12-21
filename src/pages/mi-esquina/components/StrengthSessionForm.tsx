import '../fuerza.css';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { supabase } from '@/lib/supabase';
import { isMissingColumn } from '@/lib/dbState';
import { parseStrengthSessionFromSpeech } from '@/lib/dictation';
import { aKg, desdeKg, guardarUnidad, leerUnidad, type WeightUnit } from '@/lib/units';
import { addDays, isoOf } from '@/lib/week';
import { fmtDecimal } from '@/lib/formatNumber';
import { useOnline } from '@/hooks/useOnline';
import BottomSheet from '@/components/base/BottomSheet';
import VoiceButton from '@/components/feature/VoiceButton';
import { parseRepsInput } from '../lib/repsInput';
import {
  MUSCLE_GROUPS, equipmentOf, exerciseDictationTerms, muscleGroupOf, trackingModeOf, usesBar, weightModeOf,
  type MuscleGroup, type TrackingMode, type WeightMode,
} from '../lib/exercises';
import { hasTechnique } from '../lib/exerciseTechnique';
import type { ExerciseSpec } from '../lib/dayPlan';
import { buildLastPerformance, buildSuggestion, type LastPerformance, type PerfRow, type Suggestion } from '../lib/lastPerformance';
import { clearDraft, loadDraft, saveDraft, type StrengthDraft } from '../lib/strengthDraft';
import DayChips from './DayChips';
import ExercisePicker from './ExercisePicker';
import ExerciseTechniqueCard from './ExerciseTechniqueCard';
import PlateCalculator from './PlateCalculator';

// ── Sesión construida que se devuelve al padre para guardar ──
// reps = valor bajo o fijo; repsMax = tope del rango. En tiempo y distancia,
// `reps` guarda segundos o metros. `drops` son las bajadas de una serie
// descendente: comparten set_number, no son series sueltas.
export interface BuiltDrop { reps: number; weight: number; repsMax?: number }
export interface BuiltSet { reps: number; weight: number; repsMax?: number; drops?: BuiltDrop[] }
export interface BuiltExercise {
  label: string; sets: BuiltSet[]; weightMode?: WeightMode; trackingMode?: TrackingMode; note?: string;
  /** Máquina o polea concreta en la que se hizo. */
  machine?: string;
}
export interface BuiltBlock { group: MuscleGroup; exercises: BuiltExercise[] }
export type SessionSlot = 'morning' | 'afternoon' | 'evening';
/** slot = null cuando es la única sesión del día. */
export interface BuiltSession { date: string; blocks: BuiltBlock[]; slot: SessionSlot | null }

// ── Sesión ya guardada, para editarla o repetirla. Pesos en kilos. ──
export interface EditSessionSet { reps: string; weight: string; drops?: { reps: string; weight: string }[] }
export interface EditSessionExercise { label: string; sets: EditSessionSet[]; note?: string; machine?: string }
export interface EditSessionBlock { group: MuscleGroup; exercises: EditSessionExercise[] }
export interface EditSession { date: string; slot: SessionSlot | null; blocks: EditSessionBlock[] }

// ── Estado del formulario: lo que hay escrito, en la unidad elegida ──
interface FSet { reps: string; weight: string; drops?: { reps: string; weight: string }[] }
interface FExercise { id: string; label: string; sets: FSet[]; note?: string; machine?: string }
interface FBlock { group: MuscleGroup; exercises: FExercise[] }
interface ExPerf { perf: LastPerformance; suggestion: Suggestion; tracking: TrackingMode }

const SLOT_ORDER: SessionSlot[] = ['morning', 'afternoon', 'evening'];
const uid = () => Math.random().toString(36).slice(2, 9);
/** Vacío, null y undefined son la misma máquina: "sin especificar". */
const norm = (s?: string | null) => (s || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');
const num = (s: string) => parseFloat(s.replace(',', '.')) || 0;

/** Kilos guardados → lo que se escribe en el campo. Vacío sigue vacío. */
const toField = (kg: string | number | undefined, u: WeightUnit) => {
  const n = typeof kg === 'number' ? kg : num(kg || '');
  return n > 0 ? String(+desdeKg(n, u).toFixed(2)) : '';
};
const swapUnit = (v: string, from: WeightUnit, to: WeightUnit) => (v.trim() ? toField(aKg(num(v), from), to) : v);

const blocksFromSaved = (s: EditSession, u: WeightUnit): FBlock[] => s.blocks.map((b) => ({
  group: b.group,
  exercises: b.exercises.map((e) => ({
    id: uid(), label: e.label, note: e.note, machine: e.machine,
    sets: e.sets.map((x) => ({ reps: x.reps, weight: toField(x.weight, u), drops: x.drops?.map((d) => ({ reps: d.reps, weight: toField(d.weight, u) })) })),
  })),
}));

/** Los ejercicios que ya estaban en la Agenda, con las series que se previeron. */
const blocksFromPlan = (groups: MuscleGroup[], list: ExerciseSpec[], u: WeightUnit): FBlock[] => {
  const by = new Map<MuscleGroup, FExercise[]>(groups.map((g) => [g, []]));
  list.forEach((e) => {
    const label = String(e?.name || '').trim();
    const g = muscleGroupOf(label) ?? groups[0];
    if (!label || !g) return;
    const reps = e.value ? String(e.value) : e.reps_min ? (e.reps_max && e.reps_max > e.reps_min ? `${e.reps_min}-${e.reps_max}` : String(e.reps_min)) : '10';
    by.set(g, [...(by.get(g) || []), { id: uid(), label, sets: Array.from({ length: Math.max(1, e.sets || 1) }, () => ({ reps, weight: toField(e.weight_kg, u) })) }]);
  });
  return [...by].map(([group, exercises]) => ({ group, exercises }));
};

interface Props {
  open: boolean;
  onClose: () => void;
  saving: boolean;
  onSave: (session: BuiltSession) => void;
  /** Ejercicios que ya ha registrado: se sugieren los primeros. */
  ownExercises: { label: string; group: MuscleGroup | 'other' }[];
  fighterProfileId: string;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  /** Franjas ya usadas por día: si hay otra sesión ese día, se pide la franja. */
  slotsByDate?: Record<string, SessionSlot[]>;
  /** Grupos ya decididos (del plan o del muñeco): se salta el primer paso. */
  initialGroups?: MuscleGroup[];
  /** Ejercicios planificados para ese día. */
  initialExercises?: ExerciseSpec[];
  /** Día con el que abrir, si no es hoy. */
  initialDate?: string;
  /** Sesión que se edita: al guardar, el padre reemplaza sus filas. */
  initialSession?: EditSession;
  /** Sesión que se repite: mismo contenido, pero se guarda como nueva. */
  duplicateFrom?: EditSession;
}

/** Registrar fuerza en tres pasos: músculos, ejercicios y series. */
export default function StrengthSessionForm({
  open, onClose, saving, onSave, ownExercises, fighterProfileId, showToast, slotsByDate,
  initialGroups, initialExercises, initialDate, initialSession, duplicateFrom,
}: Props) {
  const { t, i18n } = useTranslation();
  const lang: 'es' | 'en' = i18n.language === 'en' ? 'en' : 'es';
  const locale = lang === 'en' ? 'en-GB' : 'es-ES';
  const online = useOnline();
  const prefill = initialSession ?? duplicateFrom;
  const today = isoOf(new Date());

  // Kilos o libras: es de este móvil; en la base siempre van kilos.
  const [unit, setUnit] = useState<WeightUnit>(() => leerUnidad(fighterProfileId));
  const [blocks, setBlocks] = useState<FBlock[]>(() => (prefill ? blocksFromSaved(prefill, unit) : blocksFromPlan(initialGroups || [], initialExercises || [], unit)));
  const [step, setStep] = useState<1 | 2 | 3>(() => (blocks.some((b) => b.exercises.length) ? 3 : blocks.length ? 2 : 1));
  const [date, setDate] = useState(initialSession?.date ?? initialDate ?? today);
  const [slot, setSlot] = useState<SessionSlot | null>(initialSession?.slot ?? null);
  const [openEx, setOpenEx] = useState<string | null>(() => blocks.flatMap((b) => b.exercises)[0]?.id ?? null);
  const [tech, setTech] = useState<string | null>(null);
  const [plates, setPlates] = useState<string | null>(null);
  const [freeText, setFreeText] = useState('');
  const [perf, setPerf] = useState<Record<string, ExPerf>>({});

  const library = useMemo(() => exerciseDictationTerms(lang), [lang]);
  const groups = blocks.map((b) => b.group);
  const exercises = blocks.flatMap((b) => b.exercises);

  const patchEx = (id: string, fn: (e: FExercise) => FExercise) =>
    setBlocks((bs) => bs.map((b) => ({ ...b, exercises: b.exercises.map((e) => (e.id === id ? fn(e) : e)) })));
  const patchSet = (id: string, i: number, fn: (s: FSet) => FSet) =>
    patchEx(id, (e) => ({ ...e, sets: e.sets.map((s, j) => (j === i ? fn(s) : s)) }));

  const swapped = useRef<{ before: FBlock[]; after: FBlock[] } | null>(null);
  // Los números ya escritos se convierten: 100 kg pasan a ser 220,5 lb, no 100 lb.
  const changeUnit = (u: WeightUnit) => {
    if (u === unit) return;
    // Ir y volver sin tocar nada deja los números como estaban: convertir dos
    // veces redondea, y 82,5 kg acababan siendo 82,55.
    const undo = swapped.current?.after === blocks ? swapped.current.before : null;
    const after = undo ?? blocks.map((b) => ({
      ...b,
      exercises: b.exercises.map((e) => ({
        ...e, sets: e.sets.map((s) => ({ ...s, weight: swapUnit(s.weight, unit, u), drops: s.drops?.map((d) => ({ ...d, weight: swapUnit(d.weight, unit, u) })) })),
      })),
    }));
    swapped.current = { before: blocks, after };
    setBlocks(after);
    setUnit(u);
    guardarUnidad(fighterProfileId, u);
  };

  // ── Borrador: un entreno a medias sobrevive a cerrar la app ──
  const draftOn = !prefill;
  const [pending, setPending] = useState<StrengthDraft | null>(null);
  useEffect(() => { if (open && draftOn) setPending(loadDraft(fighterProfileId)); }, [open, draftOn, fighterProfileId]);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!open || !draftOn || pending || !blocks.some((b) => b.exercises.length)) return;
    timer.current = setTimeout(() => saveDraft(fighterProfileId, {
      date, slot, blocks: blocks.map((b) => ({ group: b.group, exercises: b.exercises.map((e) => ({ label: e.label, note: e.note, sets: e.sets })) })),
    }), 800);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [blocks, date, slot, open, draftOn, pending, fighterProfileId]);

  const resume = () => {
    if (!pending) return;
    const next = pending.blocks.filter((b) => (MUSCLE_GROUPS as string[]).includes(b.group)).map((b) => ({
      group: b.group as MuscleGroup, exercises: b.exercises.map((e) => ({ id: uid(), label: e.label, note: e.note, sets: e.sets.map((s) => ({ ...s })) })),
    }));
    setBlocks(next);
    if (pending.date) setDate(pending.date);
    setSlot(pending.slot);
    setOpenEx(next.flatMap((b) => b.exercises)[0]?.id ?? null);
    setStep(3);
    setPending(null);
  };
  const discard = () => { clearDraft(fighterProfileId); setPending(null); };

  // ── Franja: solo si ese día ya tiene otra sesión ──
  const used = slotsByDate?.[date] || [];
  const hasOther = used.length > 0;
  useEffect(() => {
    if (!open || initialSession) return;
    setSlot(hasOther ? SLOT_ORDER.find((s) => !(slotsByDate?.[date] || []).includes(s)) || 'evening' : null);
  }, [open, date, hasOther, initialSession, slotsByDate]);

  // ── La última vez ── solo se compara con la misma máquina, y sin las bajadas.
  const loadPerf = useCallback(async (id: string, name: string, machine?: string, guess = false) => {
    const q = (cols: string) => supabase.from('strength_sets').select(cols)
      .eq('fighter_profile_id', fighterProfileId).eq('exercise', name.trim().toLowerCase().replace(/\s+/g, ' ')).order('session_date', { ascending: false }).limit(200);
    let res = await q('session_date, reps, reps_max, weight_kg, notes, machine_label, drop_step');
    if (isMissingColumn(res.error)) res = await q('session_date, reps, reps_max, weight_kg, notes');
    const all = (res.data || []) as unknown as PerfRow[];
    // En máquina y polea, si no dices cuál, se entiende que la de la última vez.
    let m = machine;
    const eqp = equipmentOf(name);
    if (guess && !norm(m) && (eqp === 'machine' || eqp === 'cable')) {
      m = all.find((r) => (r.machine_label || '').trim())?.machine_label?.trim();
      if (m) setBlocks((prev) => prev.map((b) => ({ ...b, exercises: b.exercises.map((x) => (x.id === id && !x.machine ? { ...x, machine: m } : x)) })));
    }
    const rows = all.filter((r) => norm(r.machine_label) === norm(m) && (!r.drop_step || r.drop_step === 1));
    const p = buildLastPerformance(rows);
    const tracking = trackingModeOf(name);
    setPerf((prev) => {
      const next = { ...prev };
      if (p) next[id] = { perf: p, suggestion: buildSuggestion(p, tracking, weightModeOf(name)), tracking }; else delete next[id];
      return next;
    });
  }, [fighterProfileId]);

  const asked = useRef(new Set<string>());
  // La máquina de cada ejercicio, para la primera lectura de "la última vez".
  const machineOf = useRef<Record<string, string | undefined>>({});
  useEffect(() => { machineOf.current = Object.fromEntries(exercises.map((e) => [e.id, e.machine])); });
  const wanted = step === 3 && open ? exercises.map((e) => `${e.id}|${e.label}`).join('\n') : '';
  useEffect(() => {
    if (!wanted) return;
    wanted.split('\n').forEach((x) => {
      if (asked.current.has(x)) return;
      asked.current.add(x);
      const [id, label] = x.split('|');
      void loadPerf(id, label, machineOf.current[id], true);
    });
  }, [wanted, loadPerf]);

  const applyLast = (id: string, stepUp: boolean) => {
    const s = perf[id]?.suggestion;
    if (!s) return;
    // Al subir, solo suben las series más pesadas: las de aproximación se quedan igual.
    patchEx(id, (e) => ({ ...e, sets: s.sets.map((x) => ({ reps: x.reps, weight: toField(stepUp && s.nextWeight !== null && num(String(x.weight)) === s.lastWeight ? s.nextWeight : x.weight, unit) })) }));
  };

  // ── Elegir ──
  const toggleGroup = (g: MuscleGroup) => setBlocks((prev) => (prev.some((b) => b.group === g)
    ? prev.filter((b) => b.group !== g)
    : [...prev, { group: g, exercises: [] }].sort((a, b) => MUSCLE_GROUPS.indexOf(a.group) - MUSCLE_GROUPS.indexOf(b.group))));
  const toggleExercise = (name: string, group: MuscleGroup) => setBlocks((prev) => {
    if (prev.some((b) => b.exercises.some((e) => norm(e.label) === norm(name)))) {
      return prev.map((b) => ({ ...b, exercises: b.exercises.filter((e) => norm(e.label) !== norm(name)) }));
    }
    const tm = trackingModeOf(name);
    const fresh: FExercise = { id: uid(), label: name, sets: [{ reps: tm === 'reps' ? '10' : tm === 'time' ? '30' : '20', weight: '' }] };
    return prev.map((b) => (b.group === group ? { ...b, exercises: [...b.exercises, fresh] } : b));
  });
  const goSets = () => { setOpenEx((cur) => (exercises.some((e) => e.id === cur) ? cur : exercises[0]?.id ?? null)); setStep(3); };

  /** Texto o voz: "press banca 4x8 con 60" rellena grupos, ejercicios y series. */
  const dictate = (text: string) => {
    const parsed = parseStrengthSessionFromSpeech(text, [...ownExercises.map((e) => e.label), ...library]).filter((p) => (p.exercise || '').trim());
    if (parsed.length === 0) { showToast(t('mc_str_need_exercise'), 'error'); return; }
    const next = blocks.map((b) => ({ ...b, exercises: [...b.exercises] }));
    parsed.forEach((p) => {
      const label = p.exercise!.trim();
      const group = muscleGroupOf(label) || 'full_body';
      let block = next.find((b) => b.group === group);
      if (!block) { block = { group, exercises: [] }; next.push(block); }
      block.exercises.push({ id: uid(), label, sets: Array.from({ length: Math.max(1, p.sets ?? 1) }, () => ({ reps: p.reps ? String(p.reps) : '10', weight: p.weight ? toField(p.weight, unit) : '' })) });
    });
    next.sort((a, b) => MUSCLE_GROUPS.indexOf(a.group) - MUSCLE_GROUPS.indexOf(b.group));
    setBlocks(next);
    setOpenEx(null);
    setFreeText('');
    setStep(3);
  };

  /** Una bajada más en la última serie, ya con menos peso. */
  const addDrop = (id: string) => patchEx(id, (e) => ({
    ...e,
    sets: e.sets.map((s, i) => {
      if (i !== e.sets.length - 1) return s;
      const from = s.drops?.[s.drops.length - 1] || s;
      const w = num(from.weight) * 0.75;
      return { ...s, drops: [...(s.drops || []), { reps: from.reps, weight: w > 0 ? String(Math.round(w * 2) / 2) : '' }] };
    }),
  }));

  // ── Guardar ──
  const submit = () => {
    const built = blocks.map((b): BuiltBlock => ({
      group: b.group,
      exercises: b.exercises.map((e): BuiltExercise => {
        const tm = trackingModeOf(e.label);
        const pair = (raw: { reps: string; weight: string }): BuiltDrop | null => {
          const weight = aKg(num(raw.weight), unit);
          if (tm === 'reps') { const p = parseRepsInput(raw.reps); return p && (p.repsMax !== undefined ? { reps: p.reps, repsMax: p.repsMax, weight } : { reps: p.reps, weight }); }
          const v = parseInt(raw.reps, 10);
          return v > 0 ? { reps: v, weight } : null;
        };
        // Una serie o bajada sin repeticiones válidas se descarta, no tira el resto.
        const sets = e.sets.flatMap((s): BuiltSet[] => {
          const main = pair(s);
          if (!main) return [];
          const drops = (s.drops || []).map(pair).filter((d): d is BuiltDrop => !!d);
          return [drops.length ? { ...main, drops } : main];
        });
        return { label: e.label.trim(), sets, weightMode: weightModeOf(e.label), trackingMode: tm, note: e.note?.trim() || undefined, machine: e.machine?.trim() || undefined };
      }).filter((e) => e.sets.length > 0),
    })).filter((b) => b.exercises.length > 0);
    if (built.length === 0) { showToast(t('mc_str_no_exercises'), 'error'); return; }
    onSave({ date, blocks: built, slot });
  };

  // ── Textos cortos ──
  const yesterday = isoOf(addDays(new Date(), -1));
  const dayName = date === today ? t('mc_str_today') : date === yesterday ? t('mc_str_yesterday') : new Date(`${date}T12:00:00`).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  const repsLabel = (tm: TrackingMode) => t(tm === 'time' ? 'ap_seconds' : tm === 'distance' ? 'ap_meters' : 'ap_reps');
  const kgLabel = (name: string) => {
    const m = weightModeOf(name);
    return `${unit === 'kg' ? 'Kg' : 'Lb'}${m === 'per_side' ? ` ${t('ap_str_side')}` : m === 'per_dumbbell' ? ` ${t('ap_str_hand')}` : m === 'bodyweight' ? ` ${t('ap_str_extra')}` : ''}`;
  };
  const summary = (e: FExercise) => {
    const w = [...new Set(e.sets.map((s) => s.weight).filter(Boolean))].map((x) => fmtDecimal(num(x), 2));
    return `${e.sets.length}×${e.sets[0]?.reps || '–'}${w.length ? ` · ${w.length > 1 ? `${w[0]}–${w[w.length - 1]}` : w[0]} ${unit}` : ''}`;
  };
  const lastText = (p: ExPerf) => {
    const s = p.suggestion;
    return `${s.lastSetCount}×${s.lastRepsLabel}${p.tracking === 'time' ? ' s' : p.tracking === 'distance' ? ' m' : ''}${s.lastWeight > 0 ? ` · ${fmtDecimal(desdeKg(s.lastWeight, unit), 2)} ${unit}` : ''}`;
  };

  const exerciseBody = (e: FExercise) => {
    const tm = trackingModeOf(e.label);
    const eq = equipmentOf(e.label);
    const p = perf[e.id];
    const bar = usesBar(e.label) && weightModeOf(e.label) === 'total';
    const inputs = (v: { reps: string; weight: string }, set: (x: Partial<{ reps: string; weight: string }>) => void, label: string) => (
      <>
        <input className="ap-input" inputMode={tm === 'reps' ? 'text' : 'numeric'} value={v.reps} aria-label={`${label}: ${repsLabel(tm)}`} onFocus={(ev) => ev.target.select()} onChange={(ev) => set({ reps: ev.target.value.slice(0, 7) })} />
        <input className="ap-input" inputMode="decimal" value={v.weight} placeholder="–" aria-label={`${label}: ${kgLabel(e.label)}`} onFocus={(ev) => ev.target.select()} onChange={(ev) => set({ weight: ev.target.value.slice(0, 7) })} />
      </>
    );
    return (
      <div className="st-body">
        {p && (
          <div className="st-last">
            <p>{t('ap_ag_last', { what: lastText(p) })}{p.perf.note && <small>{p.perf.note}</small>}</p>
            <button type="button" className="ap-chip" onClick={() => applyLast(e.id, false)}>{t('mc_lp_repeat')}</button>
            {p.suggestion.nextWeight !== null && <button type="button" className="ap-chip" onClick={() => applyLast(e.id, true)}>{t('ap_str_up_to', { n: fmtDecimal(desdeKg(p.suggestion.nextWeight, unit), 2), u: unit })}</button>}
          </div>
        )}
        {/* En polea y máquina el número depende del aparato: se dice cuál, a la vista. */}
        {(eq === 'cable' || eq === 'machine') && (
          <label className="st-machine">
            <i aria-hidden className="ri-map-pin-2-line" />
            <input className="ap-input" value={e.machine || ''} maxLength={40} placeholder={t('ap_str_machine_ph')} aria-label={t('mc_str_machine_label')}
              onChange={(ev) => patchEx(e.id, (y) => ({ ...y, machine: ev.target.value }))} onBlur={() => loadPerf(e.id, e.label, e.machine)} />
          </label>
        )}
        <div className="st-sets">
          <span /><small>{repsLabel(tm)}</small><small>{kgLabel(e.label)}</small><span />
          {e.sets.map((s, i) => [
            <b key={`n${i}`}>{i + 1}</b>,
            <span key={`f${i}`} className="contents">{inputs(s, (x) => patchSet(e.id, i, (y) => ({ ...y, ...x })), `${t('ap_str_set')} ${i + 1}`)}</span>,
            e.sets.length > 1
              ? <button key={`x${i}`} type="button" className="ap-icon" aria-label={`${t('mc_str_remove_set')} ${i + 1}`} onClick={() => patchEx(e.id, (y) => ({ ...y, sets: y.sets.filter((_, j) => j !== i) }))}><i aria-hidden className="ri-close-line" /></button>
              : <span key={`x${i}`} />,
            ...(s.drops || []).map((d, j) => (
              <span key={`d${i}-${j}`} className="contents">
                <b><i aria-hidden className="ri-corner-down-right-line" /></b>
                {inputs(d, (x) => patchSet(e.id, i, (y) => ({ ...y, drops: y.drops?.map((z, k) => (k === j ? { ...z, ...x } : z)) })), t('mc_str_drop_step'))}
                <button type="button" className="ap-icon" aria-label={t('mc_str_drop_remove')} onClick={() => patchSet(e.id, i, (y) => { const rest = y.drops?.filter((_, k) => k !== j); return { ...y, drops: rest?.length ? rest : undefined }; })}><i aria-hidden className="ri-close-line" /></button>
              </span>
            )),
          ])}
        </div>
        <button type="button" className="rk-nav-btn w-full" onClick={() => patchEx(e.id, (y) => { const l = y.sets[y.sets.length - 1]; return { ...y, sets: [...y.sets, { reps: l?.reps || '10', weight: l?.weight || '' }] }; })}>
          <i aria-hidden className="ri-add-line" />{t('ap_str_set')}
        </button>
        <details className="ap-fold">
          <summary>{t('ap_str_more')}</summary>
          <div className="space-y-3 pb-2">
            <input className="ap-input" style={{ background: 'var(--panel)' }} value={e.note || ''} maxLength={200} placeholder={t('mc_str_note_ph')} aria-label={t('mc_str_note_label')} onChange={(ev) => patchEx(e.id, (y) => ({ ...y, note: ev.target.value }))} />
            <div>
              {hasTechnique(e.label) && <button type="button" className="st-opt" onClick={() => setTech(tech === e.id ? null : e.id)}><i aria-hidden className="ri-information-line" />{t('mc_mob_how')}</button>}
              {tech === e.id && <ExerciseTechniqueCard name={e.label} />}
              {bar && <button type="button" className="st-opt" onClick={() => setPlates(e.id)}><i aria-hidden className="ri-calculator-line" />{t('mc_plc_title')}</button>}
              <button type="button" className="st-opt" onClick={() => addDrop(e.id)}><i aria-hidden className="ri-arrow-down-line" />{t('ap_str_drop')}</button>
              <button type="button" className="st-opt" onClick={() => setBlocks((bs) => bs.map((b) => ({ ...b, exercises: b.exercises.filter((x) => x.id !== e.id) })))}><i aria-hidden className="ri-delete-bin-line" />{t('mc_str_remove_exercise')}</button>
            </div>
          </div>
        </details>
      </div>
    );
  };

  const footer = pending ? (
    <div className="grid gap-2">
      <button type="button" className="rk-cta w-full" onClick={resume}>{t('mc_dft_resume')}</button>
      <button type="button" className="rk-nav-btn w-full" onClick={discard}>{t('ap_str_fresh')}</button>
    </div>
  ) : step === 1 ? (
    <button type="button" className="rk-cta w-full" disabled={groups.length === 0} onClick={() => setStep(2)}>{t('ap_ag_next')}</button>
  ) : step === 2 ? (
    <button type="button" className="rk-cta w-full" disabled={exercises.length === 0} onClick={goSets}>{t('ap_ag_next')}{exercises.length > 0 && ` (${exercises.length})`}</button>
  ) : (
    <>
      {!online && <p className="ap-sub mb-2" role="alert" style={{ color: 'var(--warn)' }}>{t('mc_str_offline_warn')}</p>}
      <button type="button" className="rk-cta w-full" disabled={saving || exercises.length === 0} onClick={submit}>{saving ? t('mc_saving') : t('mc_save')}</button>
    </>
  );

  return (
    <>
      <BottomSheet open={open} onClose={onClose} onBack={pending || step === 1 ? undefined : () => setStep(step === 3 ? 2 : 1)} footer={footer}
        title={pending ? t('ap_str_draft') : t(step === 1 ? 'ap_str_what' : step === 2 ? 'ap_ag_pick_ex' : initialSession ? 'mc_str_edit_session' : 'ap_str_sets')}>
        {pending && (
          <p className="ap-sub">{t('ap_str_draft_text', {
            what: pending.blocks.flatMap((b) => b.exercises.map((e) => e.label)).filter(Boolean).join(', '),
            when: new Date(pending.savedAt).toLocaleString(locale, { weekday: 'long', hour: '2-digit', minute: '2-digit' }),
          })}</p>
        )}

        {!pending && step === 1 && (
          <div className="space-y-6">
            <div className="ap-chips">
              {MUSCLE_GROUPS.map((g) => <button key={g} type="button" aria-pressed={groups.includes(g)} onClick={() => toggleGroup(g)}>{t(`mc_str_mg_${g}`)}</button>)}
            </div>
            <DayChips value={date} onChange={setDate} />
            {hasOther && (
              <div>
                <p className="ap-legend">{t('mc_str_slot_label')}</p>
                <div className="ap-chips">
                  {SLOT_ORDER.map((s) => <button key={s} type="button" aria-pressed={slot === s} disabled={used.includes(s) && slot !== s} style={{ opacity: used.includes(s) && slot !== s ? 0.4 : 1 }} onClick={() => setSlot(s)}>{t(`mc_str_slot_${s}`)}</button>)}
                </div>
              </div>
            )}
            <details className="ap-fold">
              <summary>{t('ap_str_dictate')}</summary>
              <div className="space-y-2 pb-2">
                <textarea className="ap-input" rows={3} value={freeText} placeholder={t('mc_str_freetext_ph')} aria-label={t('ap_str_dictate')} onChange={(e) => setFreeText(e.target.value)} />
                <div className="flex gap-2">
                  <VoiceButton onResult={dictate} />
                  <button type="button" className="rk-nav-btn" disabled={!freeText.trim()} onClick={() => dictate(freeText.trim())}>{t('ap_str_fill')}</button>
                </div>
              </div>
            </details>
          </div>
        )}

        {!pending && step === 2 && (
          <ExercisePicker groups={groups} own={ownExercises} onToggle={toggleExercise} isOn={(name) => exercises.some((e) => norm(e.label) === norm(name))} />
        )}

        {!pending && step === 3 && (
          <>
            <div className="flex items-center justify-between gap-3 mb-3">
              <button type="button" className="ap-more first-letter:uppercase" style={{ margin: 0, paddingLeft: 0 }} onClick={() => setStep(1)}><span className="inline-block first-letter:uppercase">{dayName}</span><i aria-hidden className="ri-pencil-line" /></button>
              <div className="st-unit" role="group" aria-label={t('ap_str_unit')}>
                {(['kg', 'lb'] as const).map((u) => <button key={u} type="button" aria-pressed={unit === u} onClick={() => changeUnit(u)}>{u}</button>)}
              </div>
            </div>
            <div className="space-y-2">
              {exercises.map((e) => (
                <div key={e.id} className="st-ex">
                  <button type="button" className="ap-item" aria-expanded={openEx === e.id} onClick={() => setOpenEx(openEx === e.id ? null : e.id)}>
                    <span className="ap-item-text"><span>{e.label}</span>{openEx !== e.id && <small>{summary(e)}</small>}</span>
                    <i aria-hidden className={openEx === e.id ? 'ri-arrow-up-s-line' : 'ri-arrow-down-s-line'} style={{ fontSize: 20, color: 'var(--muted)' }} />
                  </button>
                  {openEx === e.id && exerciseBody(e)}
                </div>
              ))}
            </div>
            <button type="button" className="ap-more mt-2" style={{ marginInline: 'auto', display: 'flex' }} onClick={() => setStep(groups.length ? 2 : 1)}><i aria-hidden className="ri-add-line" />{t('ap_ag_add_ex')}</button>
          </>
        )}
      </BottomSheet>
      <PlateCalculator open={!!plates} onClose={() => setPlates(null)}
        onUse={(kg) => { if (plates) patchEx(plates, (e) => ({ ...e, sets: e.sets.map((s, i) => (!s.weight || i === e.sets.length - 1 ? { ...s, weight: toField(kg, unit) } : s)) })); }} />
    </>
  );
}
