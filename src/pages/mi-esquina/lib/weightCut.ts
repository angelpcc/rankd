// Plan para dar el peso: cálculo puro, sin consultas.
//
//   1. Bajada gradual (semanas): a ritmo sano hasta un peso de semana de pelea,
//      que es el límite más un pequeño margen de agua.
//   2. Semana de pelea: de ese margen al límite ajustando líquidos, que SIEMPRE
//      se recomienda hacer con un profesional.

import { addDays } from '@/lib/week';

export interface CutStep { date: Date; weight: number; final: boolean }
export interface CutPlan {
  days: number;
  toLose: number;
  fightWeekWeight: number;
  /** Kilos por semana de la bajada gradual. null = solo queda agua por ajustar. */
  perWeek: number | null;
  verdict: 'comfortable' | 'ok' | 'aggressive';
  steps: CutStep[];
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** null si no hay nada que planificar: sin datos, pesaje pasado o ya en el peso. */
export function buildCutPlan(current: number | null, target: number | null, weighIn: string | null): CutPlan | null {
  if (current === null || target === null || !weighIn) return null;
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const weighInDate = new Date(`${weighIn}T12:00:00`);
  const days = Math.round((weighInDate.getTime() - today.getTime()) / 86400000);
  const toLose = round1(current - target);
  if (days < 0 || toLose <= 0.1) return null;

  // Margen de agua de los últimos días: ~2 % del límite, entre 1 y 3 kg.
  const fightWeekWeight = round1(target + Math.min(3, Math.max(1, round1(target * 0.02))));
  const finalDays = Math.min(7, days);
  const gradualDays = days - finalDays;
  const steps: CutStep[] = [];
  let perWeek: number | null = null;
  // Sin bajada gradual casi todo es agua en pocos días: exigente por definición.
  let verdict: CutPlan['verdict'] = 'aggressive';

  if (current > fightWeekWeight && gradualDays > 0) {
    const gradual = round1(current - fightWeekWeight);
    const weeks = Math.max(1, Math.round(gradualDays / 7));
    perWeek = round1(gradual / (gradualDays / 7));
    verdict = perWeek <= 0.7 ? 'comfortable' : perWeek <= 1 ? 'ok' : 'aggressive';
    const fightWeekStart = addDays(weighInDate, -finalDays);
    for (let i = 1; i <= weeks; i++) {
      steps.push({ date: addDays(fightWeekStart, -(weeks - i) * 7), weight: round1(current - gradual * (i / weeks)), final: false });
    }
  }
  steps.push({ date: weighInDate, weight: target, final: true });
  return { days, toLose, fightWeekWeight, perWeek, verdict, steps };
}
