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
  anti_extension: { abs: 2, obliques: 2 },
  anti_rotation: { obliques: 2, abs: 1 },
  rotation: { obliques: 2, abs: 1 },
  flexion: { abs: 2, obliques: 1, 'hip-flexors': 1 },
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

// Los que ni su zona ni su grupo describen: «potencia» y «cuerpo entero» son
// movimientos muy distintos, y el cuello va con el abdomen en la biblioteca.
const NECK: Work = { neck: 2, traps: 1 };
const PUSH: Work = { pec: 2, triceps: 2, 'delt-front': 1, abs: 1 };
const ROPES: Work = { 'delt-front': 2, 'delt-side': 2, forearm: 1, abs: 1, obliques: 1, quads: 1 };
const OWN: Record<string, Work> = {
  'Isométrico de cuello': NECK, 'Isométrico lateral de cuello': NECK, 'Cuello con banda': NECK, 'Puente de lucha': { ...NECK, erectors: 1, glutes: 1 },
  'Mountain climbers': { abs: 2, obliques: 2, 'hip-flexors': 1, 'delt-front': 1 },
  'Paseo maleta': { obliques: 2, forearm: 2, traps: 1, 'glute-med': 1 },
  'Flexión pliométrica': PUSH, 'Flexiones con palmada': PUSH, 'Lanzamiento de balón medicinal': PUSH,
  'Golpeo con banda': { ...PUSH, 'delt-front': 2, obliques: 1 },
  'Lanzamiento rotacional con balón': { obliques: 2, glutes: 2, abs: 1, quads: 1 },
  'Golpe de balón medicinal': { lats: 2, abs: 2, obliques: 1, triceps: 1 },
  'Mazo sobre neumático': { lats: 2, abs: 2, obliques: 2, forearm: 1, glutes: 1 },
  'Olas alternas con cuerdas': ROPES, 'Olas dobles con cuerdas': ROPES, 'Latigazo con cuerdas': { ...ROPES, lats: 2, abs: 2 },
  'Cargada de fuerza': { quads: 2, glutes: 2, traps: 2, hamstrings: 1, calves: 1 },
  'Tirón de cargada': { glutes: 2, hamstrings: 2, traps: 2, quads: 1, calves: 1, erectors: 1 },
  'Balanceo con kettlebell': { glutes: 2, hamstrings: 2, erectors: 1, abs: 1 },
  'Push press': { 'delt-front': 2, 'delt-side': 2, quads: 2, triceps: 1, glutes: 1 },
  Thruster: { quads: 2, glutes: 2, 'delt-front': 2, triceps: 1 }, 'Wall ball': { quads: 2, glutes: 2, 'delt-front': 2, triceps: 1 },
  'Cargada y press': { quads: 2, glutes: 2, 'delt-front': 2, traps: 1, triceps: 1 },
  Arrancada: { quads: 2, glutes: 2, traps: 2, 'delt-side': 1, hamstrings: 1 },
  'Man maker': { pec: 2, lats: 2, 'delt-front': 1, triceps: 1, quads: 1 },
  'Devil press': { glutes: 2, 'delt-front': 2, hamstrings: 1, pec: 1, erectors: 1 },
  'Peso muerto con remo': { glutes: 2, hamstrings: 2, lats: 2, erectors: 1, rhomboids: 1 },
  'Levantada turca': { 'delt-side': 2, abs: 2, obliques: 2, glutes: 1 },
  Burpee: { pec: 2, quads: 2, 'delt-front': 1, triceps: 1, glutes: 1 },
  Sprawl: { abs: 2, 'hip-flexors': 2, quads: 1, 'delt-front': 1 },
  'Oso caminando': { abs: 2, 'delt-front': 2, obliques: 1, quads: 1 },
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
  Object.assign(out, OWN[e?.es ?? ''] ?? (zone ? ZONE[zone] : GROUP[main]));
  cache.set(key, out);
  return out;
}
