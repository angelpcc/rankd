// Lo que comparten las pantallas del entrenador. Mismos tipos de sesión que el
// diario del peleador: las claves mc_st_* son globales.
export const CLUB_TYPES = [
  { value: 'sparring', key: 'mc_st_sparring', icon: 'ri-boxing-line' },
  { value: 'tecnica', key: 'mc_st_tecnica', icon: 'ri-focus-3-line' },
  { value: 'fuerza', key: 'mc_st_fuerza', icon: 'ri-weight-line' },
  { value: 'cardio', key: 'mc_st_cardio', icon: 'ri-run-line' },
  { value: 'flexibilidad', key: 'mc_st_flexibilidad', icon: 'ri-body-scan-line' },
  { value: 'recuperacion', key: 'mc_st_recuperacion', icon: 'ri-heart-pulse-line' },
];
export const typeOf = (v: string) => CLUB_TYPES.find((s) => s.value === v) || CLUB_TYPES[1];

export const PARTS = [
  { value: 'morning', key: 'cl_plan_part_morning' },
  { value: 'afternoon', key: 'cl_plan_part_afternoon' },
  { value: 'evening', key: 'cl_plan_part_evening' },
];
export const partOf = (v: string) => PARTS.find((p) => p.value === v) || PARTS[2];
export const PART_ORDER: Record<string, number> = { morning: 0, afternoon: 1, evening: 2 };

export function isoOf(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function addDays(d: Date, n: number): Date { const x = new Date(d); x.setDate(x.getDate() + n); return x; }
export function mondayOf(d: Date): Date {
  const x = new Date(d); x.setHours(0, 0, 0, 0);
  return addDays(x, -((x.getDay() + 6) % 7));
}
