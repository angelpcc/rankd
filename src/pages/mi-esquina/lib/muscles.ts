// Qué músculos se ponen en rojo en la figura de cada ejercicio: los que mandan,
// en rojo vivo (2); los que ayudan, en rojo suave (1). Sale de lo que la
// biblioteca ya sabe de cada uno: su zona, su grupo y los que acompañan.
import type { Work } from '@/components/app/figure/body/skin';
import { focusOf, libExerciseOf, type ExerciseFocus, type MuscleGroup } from './exercises';

const ZONE: Record<ExerciseFocus, Work> = {
  vertical_pull: { lats: 2, rhomboids: 1, 'delt-rear': 1, brachialis: 1 },
  horizontal_pull: { lats: 2, rhomboids: 2, traps: 1, 'delt-rear': 1 },
  lat_isolation: { lats: 2, serratus: 1 },
  upper_back: { rhomboids: 2, traps: 2, 'delt-rear': 1 },
  chest_upper: { pec: 2, 'delt-front': 1 },
  chest_mid: { pec: 2, 'delt-front': 1 },
  chest_lower: { pec: 2 },
  chest_isolation: { pec: 2, 'delt-front': 1 },
  delt_front: { 'delt-front': 2, 'delt-side': 1 },
  delt_side: { 'delt-side': 2 },
  delt_rear: { 'delt-rear': 2, rhomboids: 1 },
  rotator: { 'delt-rear': 2, rhomboids: 1 },
  traps: { traps: 2 },
  curl_standard: { biceps: 2, brachialis: 1 },
  curl_stretch: { biceps: 2, brachialis: 1 },
  curl_peak: { biceps: 2, brachialis: 1 },
  curl_forearm: { brachialis: 2, forearm: 2, biceps: 1 },
  tri_pushdown: { triceps: 2 },
  tri_overhead: { triceps: 2 },
  tri_compound: { triceps: 2, pec: 1, 'delt-front': 1 },
  quad: { quads: 2, glutes: 1, adductors: 1 },
  hamstring: { hamstrings: 2 },
  glute: { glutes: 2, 'glute-med': 1, hamstrings: 1 },
  calf: { calves: 2 },
  adductor: { adductors: 2 },
  abductor: { 'glute-med': 2, glutes: 1 },
  anti_extension: { abs: 2, obliques: 1 },
  anti_rotation: { obliques: 2, abs: 1 },
  rotation: { obliques: 2, abs: 1 },
  flexion: { abs: 2, 'hip-flexors': 1 },
  carry: { forearm: 2, traps: 2, obliques: 1 },
  hinge: { hamstrings: 2, glutes: 2, erectors: 2 },
};

const GROUP: Record<MuscleGroup, Work> = {
  back: { lats: 2, rhomboids: 1, traps: 1 },
  chest: { pec: 2 },
  shoulders: { 'delt-front': 2, 'delt-side': 2, 'delt-rear': 1 },
  biceps: { biceps: 2, brachialis: 1 },
  triceps: { triceps: 2 },
  legs: { quads: 2, glutes: 2, hamstrings: 1 },
  core: { abs: 2, obliques: 1 },
  power: { quads: 2, glutes: 2, hamstrings: 1, calves: 1 },
  full_body: { quads: 2, glutes: 2, 'delt-front': 1, abs: 1 },
};

const cache = new Map<string, Work>();

/** Los músculos de un ejercicio. Si no está en la biblioteca, los de su grupo. */
export function workOf(name: string, group?: MuscleGroup | null): Work | undefined {
  const e = libExerciseOf(name), key = e?.es ?? `:${group ?? ''}`, known = cache.get(key);
  if (known) return known;
  const main = e?.group ?? group;
  if (!main) return undefined;
  const zone = focusOf(name), out: Work = {};
  // Primero los que acompañan, siempre en suave; encima, los que mandan.
  e?.secondary?.forEach((g) => (Object.keys(GROUP[g]) as (keyof Work)[]).forEach((m) => { out[m] = 1; }));
  Object.assign(out, zone ? ZONE[zone] : GROUP[main]);
  cache.set(key, out);
  return out;
}
