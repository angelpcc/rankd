import { addDays, isoOf } from './week';

/** Periodos para mirar un gráfico, en días. null = todo. */
export const PERIODS: [number | null, string][] = [[28, 'mc_sp_period_4w'], [84, 'mc_sp_period_12w'], [180, 'mc_sp_period_6m'], [null, 'mc_sp_period_all']];

/** Primer día de un periodo, en ISO. '' = desde siempre. */
export const sinceOf = (days: number | null): string => (days === null ? '' : isoOf(addDays(new Date(), -days)));

/** El periodo más corto en el que hay al menos dos días que comparar. */
export function shortestPeriod(dates: string[], min = 84): number | null {
  const days = [...new Set(dates)];
  return PERIODS.find(([d]) => d !== null && d >= min && days.filter((x) => x >= sinceOf(d)).length > 1)?.[0] ?? null;
}
