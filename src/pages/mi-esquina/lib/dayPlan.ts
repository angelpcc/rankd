// Modelo compartido del "plan por día" (day_plan_items, migración 0042).
//
// Cinco tipos de bloque. Solo `strength` y `activity` llevan tick (completed);
// `meal`, `supplement` y `note` son anotaciones informativas — nunca checkbox.
// Lo usan la Agenda (vista Día/Semana/Mes), Planificar y el Asesor.

import type { MuscleGroup, WeightMode, TrackingMode } from './exercises';
import { weightModeOf, trackingModeOf } from './exercises';
import { desdeKg, type WeightUnit } from '@/lib/units';
import { fmtDecimal } from '@/lib/formatNumber';

export type DayPlanKind = 'strength' | 'activity' | 'meal' | 'supplement' | 'note';

export type MealSlot = 'desayuno' | 'comida' | 'cena' | 'snack';

/**
 * Un ejercicio planificado (o registrado) en detalle. `value` guarda segundos
 * (tracking_mode 'time') o metros ('distance'); en 'reps' se usan reps_min /
 * reps_max. `weight_kg` es el número tal cual lo teclea el usuario, interpretado
 * según `weight_mode`.
 */
export interface ExerciseSpec {
  name: string;
  sets: number;
  reps_min?: number;
  reps_max?: number;
  value?: number;
  weight_kg?: number;
  weight_mode?: WeightMode;
  tracking_mode?: TrackingMode;
}

// ── ENLACE A LO EJECUTABLE (puntos 21 y 21bis) ──
//
// Un bloque de la Agenda puede apuntar a la rutina o al protocolo que lo va a
// resolver. Con eso, tocar "Fuerza — Espalda y Pecho" en el viernes abre
// directamente ESE día de ESA rutina con sus series listas para marcar, en vez
// de obligar a ir a Fuerza a buscarla.
//
// Son campos OPCIONALES dentro de un payload jsonb: los bloques creados a mano
// antes de esto siguen funcionando igual (solo no tienen acceso directo), y no
// hace falta migrar nada.

// exercises: los flujos antiguos (dictado, Asesor) escriben un string libre;
// el planificador en detalle escribe ExerciseSpec[]. Los renderers aceptan ambos.
/**
 * Lo que se hizo DE VERDAD en un bloque ya completado.
 *
 * Va aparte de lo planificado, no lo pisa: el plan decía "pecho y espalda" y
 * esto dice "Press banca ×4 · Remo ×3, 7 series". Así la Agenda puede enseñar
 * un resumen de dos líneas de lo que pasó sin perder lo que se había previsto,
 * y se pueden comparar los dos.
 *
 * Lo escribe `lib/planTicks.ts` al marcar el bloque, leyendo las sesiones
 * reales. Nadie lo escribe a mano.
 */
export interface DoneSummary {
  /** "Press banca ×4 · Remo ×3" o "Correr · 35 min". Ya listo para pintar. */
  text: string;
  /** Series totales (fuerza) o minutos totales (actividad). Para el detalle. */
  total?: number;
}

export interface StrengthPayload {
  groups: string[];
  exercises?: string | ExerciseSpec[];
  note?: string;
  /** Resumen de lo realmente entrenado. Solo en bloques completados. */
  done?: DoneSummary;
  /** Rutina preescrita (workout_routines) que resuelve este bloque. */
  routine_id?: string;
  /** Día concreto dentro de esa rutina. */
  routine_day_id?: string;
  /** Nombre legible, para poder enseñarlo sin cargar la rutina entera. */
  routine_name?: string;
}
export interface ActivityPayload {
  kind: string;
  duration_min?: number;
  distance_km?: number;
  meters?: number;
  rounds?: number;
  round_duration_sec?: number;
  pace_sec_per_km?: number;
  note?: string;
  /** Protocolo (activity_protocols) que resuelve este bloque. */
  protocol_id?: string;
  /** Nombre legible del protocolo ("Cardio tarde — grasa"). */
  protocol_name?: string;
  /**
   * Entreno de boxeo por asaltos (boxing_sessions) que resuelve este bloque.
   *
   * Va aparte de `protocol_id` porque no se abre igual: un protocolo se
   * reproduce por tramos dentro de Mi Esquina, y un entreno de boxeo arranca el
   * TEMPORIZADOR DEL RING con sus asaltos ya configurados. Distinto destino,
   * distinto campo — meterlos en el mismo obligaría a adivinar cuál es cuál.
   */
  boxing_id?: string;
  /** Nombre legible del entreno de boxeo, para pintarlo sin cargarlo entero. */
  boxing_name?: string;
  /** Resumen de lo realmente hecho. Solo en bloques completados. */
  done?: DoneSummary;
}
export interface MealPayload {
  slot: MealSlot;
  text: string;
  /** Minutos de preparación, si el plan los estimó. */
  minutes?: number;
}
export interface SupplementPayload { name: string; time?: string }
export interface NotePayload { text: string }

export type DayPlanPayload =
  | StrengthPayload | ActivityPayload | MealPayload | SupplementPayload | NotePayload;

export interface DayPlanItem {
  id: string;
  fighter_profile_id: string;
  plan_date: string;              // 'YYYY-MM-DD'
  kind: DayPlanKind;
  payload: DayPlanPayload;
  completed: boolean;
  /**
   * De dónde salió el bloque.
   *
   * `logged` faltaba en este tipo aunque `planTicks.ts` lo escribe desde el
   * principio: es el bloque que la app crea SOLA al registrar un entreno que no
   * estaba planificado. Distinguirlo importa — un `logged` nunca es "lo que
   * toca", es el recibo de algo ya hecho (ver lib/todayTraining.ts).
   */
  source: 'manual' | 'advisor' | 'template' | 'logged';
  created_at?: string;
}

/** Orden de prioridad de los bloques en la vista Día y en el preview de Semana. */
export const KIND_ORDER: DayPlanKind[] = ['strength', 'activity', 'meal', 'supplement', 'note'];

export const KIND_META: Record<DayPlanKind, { icon: string; hex: string; labelKey: string; tick: boolean }> = {
  strength:   { icon: 'ri-weight-line',      hex: '#fb923c', labelKey: 'mc_dp_kind_strength',   tick: true },
  activity:   { icon: 'ri-run-line',         hex: '#4ade80', labelKey: 'mc_dp_kind_activity',   tick: true },
  meal:       { icon: 'ri-restaurant-line',  hex: '#38bdf8', labelKey: 'mc_dp_kind_meal',       tick: false },
  supplement: { icon: 'ri-capsule-line',     hex: '#C9A84C', labelKey: 'mc_dp_kind_supplement', tick: false },
  note:       { icon: 'ri-sticky-note-line', hex: '#a1a1aa', labelKey: 'mc_dp_kind_note',       tick: false },
};

// ── Tipos de actividad no-fuerza (activity_sessions + payload.kind de day_plan_items) ──
// value = clave interna (se guarda en BD); labelKey = i18n; fields = qué inputs
// pide cada tipo, más allá de la duración y la nota (comunes a todos).
//
// La lista crece sin migración: `kind` es texto libre en la base. Al añadir un
// tipo aquí queda disponible en el registro, en la Agenda y en los PROTOCOLOS
// (lib/protocols.ts decide qué variables pedirle; lo que no esté declarado
// recibe la variable genérica de esfuerzo, así que ningún tipo se queda fuera).
export type ActivityField = 'distance_km' | 'pace' | 'meters' | 'rounds' | 'round_duration' | 'incline';

export interface ActivityKindCfg {
  value: string;
  labelKey: string;
  icon: string;
  hex: string;
  /** Campos propios del tipo (además de duración + nota). */
  fields: ActivityField[];
  /** true si `rounds` aplica (boxeo). */
  rounds?: boolean;
}

export const ACTIVITY_KINDS: ActivityKindCfg[] = [
  { value: 'correr',   labelKey: 'mc_act_kind_correr',   icon: 'ri-run-line',         hex: '#22c55e', fields: ['distance_km', 'pace', 'incline'] },
  { value: 'cinta',    labelKey: 'mc_act_kind_cinta',    icon: 'ri-run-line',         hex: '#16a34a', fields: ['distance_km', 'pace', 'incline'] },
  { value: 'boxeo',    labelKey: 'mc_act_kind_boxeo',    icon: 'ri-boxing-line',      hex: '#E10600', fields: ['rounds', 'round_duration'], rounds: true },
  { value: 'caminar',  labelKey: 'mc_act_kind_caminar',  icon: 'ri-footprint-line',   hex: '#84cc16', fields: ['distance_km', 'pace', 'incline'] },
  { value: 'bici',     labelKey: 'mc_act_kind_bici',     icon: 'ri-riding-line',      hex: '#3b82f6', fields: ['distance_km', 'incline'] },
  { value: 'eliptica', labelKey: 'mc_act_kind_eliptica', icon: 'ri-walk-line',        hex: '#8b5cf6', fields: ['distance_km'] },
  { value: 'remo',     labelKey: 'mc_act_kind_remo',     icon: 'ri-ship-line',        hex: '#0ea5e9', fields: ['meters'] },
  { value: 'natacion', labelKey: 'mc_act_kind_natacion', icon: 'ri-drop-line',        hex: '#38bdf8', fields: ['meters'] },
  { value: 'cuerda',   labelKey: 'mc_act_kind_cuerda',   icon: 'ri-donut-chart-line', hex: '#a78bfa', fields: [] },
  { value: 'crossfit', labelKey: 'mc_act_kind_crossfit', icon: 'ri-fire-line',        hex: '#f97316', fields: ['rounds'], rounds: true },
  { value: 'hyrox',    labelKey: 'mc_act_kind_hyrox',    icon: 'ri-medal-line',       hex: '#eab308', fields: ['distance_km', 'rounds'], rounds: true },
  { value: 'funcional', labelKey: 'mc_act_kind_funcional', icon: 'ri-timer-flash-line', hex: '#f43f5e', fields: ['rounds'], rounds: true },
  { value: 'calistenia', labelKey: 'mc_act_kind_calistenia', icon: 'ri-body-scan-line', hex: '#14b8a6', fields: ['rounds'], rounds: true },
  { value: 'otro',     labelKey: 'mc_act_kind_otro',     icon: 'ri-more-line',        hex: '#6b7280', fields: [] },
];

export const activityKindCfg = (v: string): ActivityKindCfg =>
  ACTIVITY_KINDS.find((k) => k.value === v) || ACTIVITY_KINDS[ACTIVITY_KINDS.length - 1];

export const MEAL_SLOTS: { value: MealSlot; labelKey: string }[] = [
  { value: 'desayuno', labelKey: 'mc_dp_slot_desayuno' },
  { value: 'comida',   labelKey: 'mc_dp_slot_comida' },
  { value: 'cena',     labelKey: 'mc_dp_slot_cena' },
  { value: 'snack',    labelKey: 'mc_dp_slot_snack' },
];

type TFn = (key: string, opts?: Record<string, unknown>) => string;

/** "5:30" a partir de segundos por km. */
export function paceLabel(secPerKm: number): string {
  const s = Math.round(secPerKm);
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

/** Ritmo en seg/km a partir de duración (min) y distancia (km). null si falta algo. */
export function computePace(durationMin?: number, distanceKm?: number): number | null {
  if (!durationMin || !distanceKm || distanceKm <= 0) return null;
  return Math.round((durationMin * 60) / distanceKm);
}

/** "5:30" o "330" → segundos. 0 si no parsea. */
export function paceToSec(raw: string): number {
  const s = raw.trim();
  const m = s.match(/^(\d+):(\d{1,2})$/);
  if (m) return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
  const n = parseInt(s, 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// ── Formato de un ejercicio / serie de fuerza según sus modos ──

/**
 * Peso de una serie ya con su modo: "55 kg" / "22 kg/mancuerna" / "20 kg/lado"
 * / "peso corporal" / "+10 kg lastre".
 *
 * ── POR QUÉ LLEVA UNIDAD ──
 *
 * En la base solo hay kilos y eso no cambia (ver lib/units.ts). Pero quien
 * entrena con discos y máquinas en libras metía "135 lb" en el formulario, se
 * guardaban 61,23 kg, y al mirar el historial leía 61,23. Es decir: podías
 * APUNTAR en libras pero no VOLVER A LEERLO en libras, que es la mitad que
 * sirve para algo. Con la máquina delante marcada en 135, tener que convertir
 * de cabeza a mitad de serie es justo el problema que las libras venían a
 * quitar.
 *
 * Por defecto kilos, para que cualquier llamada que no se entere siga bien.
 */
export function fmtWeight(weightKg: number | undefined, mode: WeightMode | undefined, t: TFn, unidad: WeightUnit = 'kg'): string {
  const w = desdeKg(weightKg ?? 0, unidad);
  const n = fmtDecimal(w, 2);
  const m = mode ?? 'total';
  // `u` es la unidad que se pinta. Iba escrita a mano dentro del texto
  // traducido ("{{n}} kg"), que es lo que hacía imposible cambiarla.
  const u = unidad;
  if (m === 'bodyweight') return w > 0 ? t('mc_str_wt_bw_load', { n, u }) : t('mc_str_wt_bw');
  if (w <= 0) return '';
  if (m === 'per_side') return t('mc_str_wt_per_side', { n, u });
  if (m === 'per_dumbbell') return t('mc_str_wt_per_dumbbell', { n, u });
  return t('mc_str_wt_total', { n, u });
}

interface SetOpts { repsMin?: number; repsMax?: number; value?: number; trackingMode?: TrackingMode }

/** "10", "8–10", "45 s", "20 m". Solo el valor de una serie, sin "N×" ni peso. */
export function fmtSetValue(opts: SetOpts, t: TFn): string {
  const tm = opts.trackingMode ?? 'reps';
  if (tm === 'time') return `${opts.value ?? 0} ${t('mc_str_unit_sec')}`;
  if (tm === 'distance') return `${opts.value ?? 0} ${t('mc_str_unit_m')}`;
  return opts.repsMax && opts.repsMax > (opts.repsMin ?? 0)
    ? `${opts.repsMin ?? 0}–${opts.repsMax}`
    : String(opts.repsMin ?? 0);
}

/** "4×10", "4×8–10", "3×45 s", "4×20 m". Sin el peso. */
export function fmtSetCount(sets: number, opts: SetOpts, t: TFn): string {
  return `${sets}×${fmtSetValue(opts, t)}`;
}

/** "Jalón al pecho · 4×10 · 55 kg" / "Plancha · 3×45 s" / "Crunch · 4×20". */
export function fmtExerciseSpec(spec: ExerciseSpec, t: TFn, unidad: WeightUnit = 'kg'): string {
  const wm = spec.weight_mode ?? weightModeOf(spec.name);
  const tm = spec.tracking_mode ?? trackingModeOf(spec.name);
  const count = fmtSetCount(spec.sets, { repsMin: spec.reps_min, repsMax: spec.reps_max, value: spec.value, trackingMode: tm }, t);
  const weight = fmtWeight(spec.weight_kg, wm, t, unidad);
  return [spec.name, count, weight].filter(Boolean).join(' · ');
}

/** Normaliza `payload.exercises` a array de líneas de texto para mostrar. */
export function exerciseLines(exercises: string | ExerciseSpec[] | undefined, t: TFn, unidad: WeightUnit = 'kg'): string[] {
  if (!exercises) return [];
  if (typeof exercises === 'string') return exercises.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
  return exercises.map((e) => fmtExerciseSpec(e, t, unidad));
}

/**
 * Cómo se LLAMA un bloque de fuerza, en todas partes igual.
 *
 * Primero su nombre ("Pecho, hombro y tríceps", "Empuje A"), luego los grupos,
 * y solo si no hay nada, "Fuerza". El plan guarda el nombre en `routine_name`,
 * pero la Agenda, el programa de Fuerza y el "hoy toca" solo miraban los
 * grupos: un día puesto SOLO por el nombre, sin ejercicios, salía como
 * "Fuerza" a secas. Se llamaba distinto según la pantalla.
 */
export function strengthTitle(p: StrengthPayload, t: TFn): string {
  return p.routine_name?.trim()
    || (p.groups || []).map((g) => t(`mc_str_mg_${g}`, { defaultValue: g })).join(' + ')
    || t('mc_dp_kind_strength');
}

/** Resumen de una línea para el preview de la vista Semana / la vista Día. */
/** `brief`: sin los minutos, para las listas de la Agenda. */
export function summarizeItem(item: DayPlanItem, t: TFn, brief = false): string {
  switch (item.kind) {
    case 'strength': {
      return strengthTitle(item.payload as StrengthPayload, t);
    }
    case 'activity': {
      const p = item.payload as ActivityPayload;
      // Con protocolo, SU nombre: tres opciones de un sábado salían las tres
      // como "Cinta · 45 min" y no había forma de distinguirlas en la semana.
      const name = p.protocol_name || t(activityKindCfg(p.kind).labelKey);
      const bits: string[] = [];
      if (p.distance_km) bits.push(`${p.distance_km} km`);
      else if (p.meters) bits.push(`${p.meters} m`);
      else if (p.rounds) bits.push(t('mc_av_rounds_short', { n: p.rounds }));
      else if (p.duration_min && !brief) bits.push(`${p.duration_min} min`);
      return bits.length ? `${name} · ${bits.join(' · ')}` : name;
    }
    case 'meal': {
      const p = item.payload as MealPayload;
      const slot = t(`mc_dp_slot_${p.slot}`, { defaultValue: p.slot });
      return `${slot}: ${p.text}`;
    }
    case 'supplement': {
      const p = item.payload as SupplementPayload;
      return p.time ? `${p.time} · ${p.name}` : p.name;
    }
    case 'note':
      return (item.payload as NotePayload).text || t('mc_dp_kind_note');
  }
}

/** Etiqueta corta de bloque (para cabeceras). */
export function kindLabel(kind: DayPlanKind, t: TFn): string {
  return t(KIND_META[kind].labelKey);
}

export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function isoOf(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Re-export para quien solo importe de aquí.
export type { MuscleGroup, WeightMode, TrackingMode };
