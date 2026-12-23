// Tu progreso en un ejercicio, contado con tres cifras que se entienden: el peso
// más alto, lo que podrías levantar una vez (1RM) y tu mejor serie. Sale de las
// series guardadas; aquí no se guarda nada.
import { libExerciseOf, trackingModeOf, weightModeOf, type TrackingMode, type WeightMode } from './exercises';

export interface MarkRow {
  exercise: string;
  exercise_label: string;
  session_date: string;
  /** Mañana, tarde o noche, si ese día hubo más de un entreno. */
  session_slot?: string | null;
  set_number: number;
  reps: number;
  reps_max?: number | null;
  weight_kg: number | string;
  weight_mode: string | null;
  tracking_mode: string | null;
  notes?: string | null;
  /** Máquina o polea concreta (migración 0047). */
  machine_label?: string | null;
  /** Escalón de una serie descendente (migración 0047). */
  drop_step?: number | null;
}

/** Como se guarda el nombre de un ejercicio en el historial. */
export const exerciseKey = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');

/** Con qué nombres puede estar guardado un ejercicio: en los dos idiomas y los antiguos. */
export function keysOf(name: string): string[] {
  const e = libExerciseOf(name);
  return [...new Set([name, ...(e ? [e.es, e.en, ...(e.aliases ?? [])] : [])].map(exerciseKey))];
}

/** Vacío, null y undefined son la misma máquina: "sin especificar". */
export const normMachine = (s?: string | null): string =>
  (s || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');

/**
 * 1RM estimado (Epley). Es una ESTIMACIÓN aritmética de la carga máxima
 * teórica, no una recomendación de entrenamiento ni un dato de salud; por eso
 * solo se muestra cuando hay peso y repeticiones reales que la sustenten.
 */
export function epley(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  return +(weight * (1 + reps / 30)).toFixed(1);
}

export type Metric = 'weight' | 'e1rm' | 'best' | 'reps' | 'time' | 'distance';
/** Lo mejor de un día, con la serie que lo hizo. */
export interface Mark { date: string; v: number; set: MarkRow }

export const weightModeIn = (rows: MarkRow[]): WeightMode => (rows.find((r) => r.weight_mode)?.weight_mode as WeightMode) || weightModeOf(rows[0]?.exercise_label ?? '');
export const trackingModeIn = (rows: MarkRow[]): TrackingMode => (rows.find((r) => r.tracking_mode)?.tracking_mode as TrackingMode) || trackingModeOf(rows[0]?.exercise_label ?? '');

/** Qué se puede medir en este ejercicio, según cómo se apunta. */
export function metricsOf(rows: MarkRow[]): Metric[] {
  const tm = trackingModeIn(rows);
  if (tm !== 'reps') return [tm];
  if (!rows.some((r) => Number(r.weight_kg) > 0)) return ['reps'];
  // Con lastre falta el peso de la persona: un 1RM sería inventado.
  return weightModeIn(rows) === 'bodyweight' ? ['weight', 'best'] : ['weight', 'e1rm', 'best'];
}

function valueOf(metric: Metric, r: MarkRow): number {
  const w = Number(r.weight_kg) || 0;
  return metric === 'weight' ? w : metric === 'e1rm' ? epley(w, r.reps) : metric === 'best' ? w * r.reps : r.reps;
}

/** Lo mejor de cada día, del más antiguo al más nuevo. Sin las bajadas de peso, que son otra escala. */
export function marksOf(rows: MarkRow[], metric: Metric): Mark[] {
  const by = new Map<string, Mark>();
  rows.forEach((set) => {
    if (set.drop_step && set.drop_step > 1) return;
    const v = valueOf(metric, set), cur = by.get(set.session_date);
    // Con el mismo peso, manda la serie de más repeticiones.
    if (v > 0 && (!cur || v > cur.v || (v === cur.v && set.reps > cur.set.reps))) by.set(set.session_date, { date: set.session_date, v, set });
  });
  return [...by.values()].sort((a, b) => a.date.localeCompare(b.date));
}

/** El récord: la marca más alta; si se repite, la primera vez que se hizo. */
export const recordOf = (marks: Mark[]): Mark | null => marks.reduce<Mark | null>((best, m) => (!best || m.v > best.v ? m : best), null);

/** Una rutina entrenada: cuánto se movió y cuántas repeticiones, sumando sus ejercicios. */
export interface RoutineSession { date: string; volume: number; reps: number }

/**
 * Los entrenos de un día de una rutina. Cuenta la fecha si se hizo al menos la
 * mitad de sus ejercicios: un press suelto no es la rutina. De cada ejercicio
 * se dan todos sus nombres (keysOf).
 */
export function routineSessions(rows: MarkRow[], exercises: string[][]): RoutineSession[] {
  const which = new Map(exercises.flatMap((keys, i) => keys.map((k) => [k, i] as const))), by = new Map<string, MarkRow[]>();
  rows.forEach((r) => { if (which.has(r.exercise)) by.set(r.session_date, [...(by.get(r.session_date) || []), r]); });
  return [...by].filter(([, list]) => new Set(list.map((r) => which.get(r.exercise))).size >= Math.ceil(new Set(which.values()).size / 2)).map(([date, list]) => {
    const reps = list.filter((r) => !r.tracking_mode || r.tracking_mode === 'reps');
    return { date, reps: reps.reduce((n, r) => n + r.reps, 0), volume: Math.round(reps.reduce((n, r) => (r.weight_mode === 'bodyweight' ? n : n + (Number(r.weight_kg) || 0) * r.reps), 0)) };
  }).sort((a, b) => a.date.localeCompare(b.date));
}
