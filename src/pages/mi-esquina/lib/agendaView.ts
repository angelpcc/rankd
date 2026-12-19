// Lo que enseña la Agenda de cada bloque y de cada día, listo para pintar.

import type { WeightUnit } from '@/lib/units';
import {
  KIND_META, activityKindCfg, exerciseLines, paceLabel, strengthTitle,
  type ActivityPayload, type DayPlanItem, type DayPlanKind, type MealPayload, type NotePayload,
  type StrengthPayload, type SupplementPayload,
} from './dayPlan';

type T = (key: string, opts?: Record<string, unknown>) => string;

export interface Line { icon: string; title: string; sub?: string }

export interface LoggedAct { id: string; session_date: string; kind: string; duration_min: number; rounds: number | null }
export interface LoggedStr {
  session_date: string; muscle_group: string | null; exercise_label: string;
  /** Franja (migración 0033). null = sesión única del día. */
  session_slot?: string | null;
}
export interface LoggedMeal { entry_date: string; meal_type: string | null; description: string }

/** Todo lo que de verdad se hizo un día. */
export interface DayLog {
  acts: LoggedAct[];
  /** Fuerza, una por franja: entrenar mañana y tarde son dos sesiones. */
  strength: { slot: string | null; groups: string[]; exercises: string[] }[];
  weight: number | null;
  meals: string[];
}
export const EMPTY_LOG: DayLog = { acts: [], strength: [], weight: null, meals: [] };

export function logsByDate(acts: LoggedAct[], str: LoggedStr[], weights: { entry_date: string; weight_kg: number }[], meals: LoggedMeal[]): Map<string, DayLog> {
  const m = new Map<string, DayLog>();
  const get = (d: string) => { const e = m.get(d) || { acts: [], strength: [], weight: null, meals: [] }; m.set(d, e); return e; };
  acts.forEach((a) => get(a.session_date).acts.push(a));
  str.forEach((s) => {
    const day = get(s.session_date);
    const slot = s.session_slot ?? null;
    let e = day.strength.find((x) => x.slot === slot);
    if (!e) { e = { slot, groups: [], exercises: [] }; day.strength.push(e); }
    if (s.muscle_group && !e.groups.includes(s.muscle_group)) e.groups.push(s.muscle_group);
    const label = (s.exercise_label || '').trim();
    if (label && !e.exercises.includes(label)) e.exercises.push(label);
  });
  weights.forEach((w) => { get(w.entry_date).weight = Number(w.weight_kg); });
  meals.forEach((x) => get(x.entry_date).meals.push(x.description));
  return m;
}

export function logLines(l: DayLog, t: T, locale: string): Line[] {
  return [
    ...l.strength.map((s) => ({
      icon: KIND_META.strength.icon,
      title: s.groups.map((g) => t(`mc_str_mg_${g}`, { defaultValue: g })).join(' + ') || t('mc_dp_kind_strength'),
      sub: [s.slot && t(`mc_str_slot_${s.slot}`, { defaultValue: s.slot }), s.exercises.join(', ')].filter(Boolean).join(' · ') || undefined,
    })),
    ...l.acts.map((a) => {
      const cfg = activityKindCfg(a.kind);
      return { icon: cfg.icon, title: t(cfg.labelKey), sub: [`${a.duration_min} min`, a.rounds && t('mc_av_rounds_short', { n: a.rounds })].filter(Boolean).join(' · ') };
    }),
    ...(l.weight != null ? [{ icon: 'ri-scales-2-line', title: `${l.weight.toLocaleString(locale)} kg` }] : []),
    ...(l.meals.length ? [{ icon: KIND_META.meal.icon, title: t('mc_ag_day_meals', { count: l.meals.length }), sub: l.meals.join(', ') }] : []),
  ];
}

const TRAINING: DayPlanKind[] = ['strength', 'activity'];
export const isTraining = (i: DayPlanItem) => TRAINING.includes(i.kind);
/** Puesto ese día, pero sin obligación. */
export const isOptional = (i: DayPlanItem) => !!(i.payload as { optional?: boolean })?.optional;
/** ¿Cuenta en el "2 de 5 hechos"? Los entrenos, menos los opcionales sin hacer. */
export const counts = (i: DayPlanItem) => isTraining(i) && (!isOptional(i) || i.completed);

/** Un bloque del plan: título, una línea debajo y, si los trae, sus ejercicios. */
export function itemLines(item: DayPlanItem, t: T, unit: WeightUnit): Line & { details: string[]; done?: string } {
  switch (item.kind) {
    case 'strength': {
      const p = item.payload as StrengthPayload;
      const details = exerciseLines(p.exercises, t, unit);
      const total = item.completed && p.done?.total ? ` · ${t('mc_ag_done_sets', { count: p.done.total })}` : '';
      return {
        icon: KIND_META.strength.icon, title: strengthTitle(p, t), details,
        sub: p.note || (details.length ? t('ap_ag_exercises', { count: details.length }) : undefined),
        done: item.completed && p.done ? p.done.text + total : undefined,
      };
    }
    case 'activity': {
      const p = item.payload as ActivityPayload;
      const cfg = activityKindCfg(p.kind);
      const bits = [
        p.protocol_name && t(cfg.labelKey), p.duration_min && `${p.duration_min} min`, p.distance_km && `${p.distance_km} km`,
        p.meters && `${p.meters} m`, p.rounds && t('mc_av_rounds_short', { n: p.rounds }),
        p.pace_sec_per_km && `${paceLabel(p.pace_sec_per_km)} /km`, p.note,
      ].filter(Boolean);
      return { icon: cfg.icon, title: p.protocol_name || t(cfg.labelKey), sub: bits.join(' · ') || undefined, details: [], done: item.completed ? p.done?.text : undefined };
    }
    case 'meal': {
      const p = item.payload as MealPayload;
      return { icon: KIND_META.meal.icon, title: p.text, sub: t(`mc_dp_slot_${p.slot}`, { defaultValue: p.slot }), details: [] };
    }
    case 'supplement': {
      const p = item.payload as SupplementPayload;
      return { icon: KIND_META.supplement.icon, title: p.name, sub: p.time, details: [] };
    }
    default:
      return { icon: KIND_META.note.icon, title: (item.payload as NotePayload).text || t('mc_dp_kind_note'), details: [] };
  }
}
