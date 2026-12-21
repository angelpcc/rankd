// Ejercicios de gimnasio para el muñeco: un puñado de patrones que cubren la
// mayoría de la biblioteca. Cada ejercicio se reconoce por su nombre; el que
// no tiene patrón se queda sin dibujo (mejor nada que un dibujo equivocado).
import type { Camera, Move, Pose, V3 } from './rig';
import { GUARD, strikeMoves } from './strikes';

export type Prop = 'barbell' | 'dumbbells' | 'kettlebell';

/** Lo que hay alrededor: barras, banco, cajón. Líneas en el mundo [desde, hasta, grosor]. */
export interface Scene { lines?: [V3, V3, number][] }

export interface ExAnim {
  base: Pose;
  moves: Move[];
  camera?: Camera;
  prop?: Prop;
  scene?: Scene;
  view?: [number, number, number, number];
  /** Segundos quieto entre repetición y repetición. */
  rest?: number;
}

const SIDE: Camera = { yaw: -90, pitch: 6 };
const LYING: Camera = { yaw: -62, pitch: 22 };
const FRONT: Camera = { yaw: -12, pitch: 5 };
const VIEW_TALL: [number, number, number, number] = [-1.1, -2.5, 2.2, 2.6];
const VIEW_LOW: [number, number, number, number] = [-1.15, -1.5, 2.3, 1.62];

/** De pie, de perfil, brazos colgando. */
export const STAND: Pose = {
  yaw: 0, hip: 0, drop: 0.02, lean: [0, 0], hands: 'world',
  lh: [-0.2, 0.86, 0.04], rh: [0.2, 0.86, 0.04], le: [0, -0.2, -1], re: [0, -0.2, -1],
  lf: [-0.12, 0.07, 0], rf: [0.12, 0.07, 0], lk: [0, 0, 1], rk: [0, 0, 1], feet: [6, 6],
};
const at = (p: Partial<Pose>): Pose => ({ ...STAND, ...p });
const rep = (id: string, down: Partial<Pose>, dur = 0.9, hold = 0.15): Move => ({ id, dur, hold, keys: [down] });

// ── Piernas ──
const SQUAT_BASE = at({ hands: 'neck', lh: [-0.3, -0.08, -0.08], rh: [0.3, -0.08, -0.08], le: [0, -1, -0.5], re: [0, -1, -0.5], lf: [-0.16, 0.07, 0], rf: [0.16, 0.07, 0], feet: [18, 18] });
const squat: ExAnim = {
  base: SQUAT_BASE, prop: 'barbell', camera: SIDE,
  moves: [{ id: 'squat', dur: 1, hold: 0.15, keys: [{ drop: 0.44, root: [0, 0, -0.16], lean: [36, 0] }, { drop: 0.02, root: [0, 0, 0], lean: [0, 0] }] }],
};
const LUNGE_BASE = at({ hands: 'neck', lh: [-0.24, -0.6, 0], rh: [0.24, -0.6, 0], le: [0, 0, -1], re: [0, 0, -1], lf: [-0.1, 0.07, 0.42], rf: [0.1, 0.07, -0.42], drop: 0.06, rk: [0, -0.3, 1] });
const lunge: ExAnim = {
  base: LUNGE_BASE, prop: 'dumbbells', camera: SIDE,
  moves: [{ id: 'lunge', dur: 0.9, hold: 0.15, keys: [{ drop: 0.4, lean: [4, 0] }, { drop: 0.06, lean: [0, 0] }] }],
};
const HINGE_BASE = at({ lh: [-0.22, 0.78, 0.1], rh: [0.22, 0.78, 0.1], le: [0, 0, -1], re: [0, 0, -1], lf: [-0.13, 0.07, 0], rf: [0.13, 0.07, 0] });
const hinge: ExAnim = {
  base: HINGE_BASE, prop: 'barbell', camera: SIDE,
  moves: [{ id: 'hinge', dur: 1, hold: 0.15, keys: [{ drop: 0.16, root: [0, 0, -0.16], lean: [68, 0], lh: [-0.22, 0.4, 0.24], rh: [0.22, 0.4, 0.24] }, { drop: 0.02, root: [0, 0, 0], lean: [0, 0], lh: [-0.22, 0.78, 0.1], rh: [0.22, 0.78, 0.1] }] }],
};
// Tumbado boca arriba sobre el suelo: rodillas dobladas, pies apoyados.
const ON_BACK = at({ drop: 0.83, lean: [-95, 0], root: [0, 0, 0.05], hands: 'world', lh: [-0.25, 0.07, -0.05], rh: [0.25, 0.07, -0.05], le: [0, -1, 0], re: [0, -1, 0], lf: [-0.14, 0.07, 0.42], rf: [0.14, 0.07, 0.42], lk: [0, 1, 0.3], rk: [0, 1, 0.3], feet: [0, 0] });
const bridge: ExAnim = {
  base: ON_BACK, camera: SIDE, view: VIEW_LOW,
  moves: [{ id: 'bridge', dur: 0.8, hold: 0.35, keys: [{ drop: 0.52, lean: [-128, 0], root: [0, 0, -0.03] }, { drop: 0.83, lean: [-95, 0], root: [0, 0, 0.05] }] }],
};
const jump: ExAnim = {
  base: at({ hands: 'neck', lh: [-0.22, -0.55, 0.05], rh: [0.22, -0.55, 0.05], le: [0, 0, -1], re: [0, 0, -1] }), camera: SIDE,
  rest: 0.5,
  moves: [{
    id: 'jump', dur: 0.32, hold: 0.05,
    keys: [
      { drop: 0.32, root: [0, 0, -0.08], lean: [32, 0], lh: [-0.22, -0.45, -0.35], rh: [0.22, -0.45, -0.35] },
      { drop: -0.36, root: [0, 0, 0], lean: [4, 0], lf: [-0.12, 0.42, 0.05], rf: [0.12, 0.42, 0.05], lk: [0, 0, 1], rk: [0, 0, 1], lh: [-0.22, 0.45, 0.2], rh: [0.22, 0.45, 0.2] },
      { drop: 0.26, root: [0, 0, -0.06], lean: [26, 0], lf: [-0.12, 0.07, 0], rf: [0.12, 0.07, 0], lh: [-0.22, -0.45, 0.25], rh: [0.22, -0.45, 0.25] },
    ],
  }],
};
const swing: ExAnim = {
  base: at({ lh: [-0.04, 0.72, 0.12], rh: [0.04, 0.72, 0.12], lf: [-0.18, 0.07, 0], rf: [0.18, 0.07, 0], feet: [15, 15] }), prop: 'kettlebell', camera: SIDE, rest: 0.1,
  moves: [{
    id: 'swing', dur: 0.55, hold: 0.05,
    keys: [
      { drop: 0.16, root: [0, 0, -0.14], lean: [58, 0], lh: [-0.04, 0.5, -0.12], rh: [0.04, 0.5, -0.12] },
      { drop: 0.01, root: [0, 0, 0], lean: [-4, 0], lh: [-0.04, 1.32, 0.52], rh: [0.04, 1.32, 0.52] },
    ],
  }],
};

// ── Empuje ──
// Tumbado en un banco: la cabeza hacia atrás (z negativa), pies en el suelo.
const BENCH: Scene = { lines: [[[0, 0.42, -0.62], [0, 0.42, 0.42], 0.12], [[0, 0.42, -0.45], [0, 0.04, -0.45], 0.05], [[0, 0.42, 0.28], [0, 0.04, 0.28], 0.05]] };
const ON_BENCH = at({ drop: 0.45, lean: [-90, 0], root: [0, 0, 0.36], lf: [-0.22, 0.07, 0.72], rf: [0.22, 0.07, 0.72], lk: [0, 1, 0.2], rk: [0, 1, 0.2], le: [-1, -0.6, 0], re: [1, -0.6, 0], feet: [10, 10] });
const bench: ExAnim = {
  base: { ...ON_BENCH, lh: [-0.26, 1.04, -0.08], rh: [0.26, 1.04, -0.08] }, prop: 'barbell', camera: LYING, scene: BENCH, view: [-1.2, -1.75, 2.4, 1.9],
  moves: [rep('bench', { lh: [-0.3, 0.66, 0], rh: [0.3, 0.66, 0] })],
};
const fly: ExAnim = {
  base: { ...ON_BENCH, lh: [-0.14, 1.02, -0.08], rh: [0.14, 1.02, -0.08], le: [-1, -0.3, 0], re: [1, -0.3, 0] }, prop: 'dumbbells', camera: LYING, scene: BENCH, view: [-1.2, -1.75, 2.4, 1.9],
  moves: [rep('fly', { lh: [-0.68, 0.62, -0.06], rh: [0.68, 0.62, -0.06] })],
};
const PLANK_UP: Partial<Pose> = { drop: 0.4, lean: [70, 0], root: [0, 0, 0], lh: [-0.22, 0.06, 0.48], rh: [0.22, 0.06, 0.48] };
const PUSH_BASE = at({ ...PLANK_UP, lf: [-0.1, 0.07, -0.86], rf: [0.1, 0.07, -0.86], lk: [0, -1, 0.2], rk: [0, -1, 0.2], le: [-0.3, 1, -0.8], re: [0.3, 1, -0.8], feet: [0, 0] });
const pushup: ExAnim = {
  base: PUSH_BASE, camera: SIDE, view: VIEW_LOW,
  moves: [rep('pushup', { drop: 0.62, lean: [80, 0], root: [0, 0, -0.03] }, 0.8, 0.1)],
};
const climbers: ExAnim = {
  base: PUSH_BASE, camera: SIDE, view: VIEW_LOW, rest: 0,
  moves: [{ id: 'climbers', dur: 0.28, keys: [{ rf: [0.1, 0.25, -0.1], rk: [0, -1, 0.4] }, { rf: [0.1, 0.07, -0.86], lf: [-0.1, 0.25, -0.1], lk: [0, -1, 0.4] }, { lf: [-0.1, 0.07, -0.86] }] }],
};
const ohp: ExAnim = {
  base: at({ hands: 'neck', lh: [-0.24, -0.06, 0.1], rh: [0.24, -0.06, 0.1], le: [-0.4, -1, 0.4], re: [0.4, -1, 0.4] }), prop: 'barbell', camera: SIDE, view: VIEW_TALL,
  moves: [rep('ohp', { lh: [-0.22, 0.52, 0.02], rh: [0.22, 0.52, 0.02], le: [-1, 0, 0], re: [1, 0, 0] }, 0.8)],
};
const DIP_BARS: Scene = { lines: [[[0.26, 1.3, -0.3], [0.26, 1.3, 0.3], 0.05], [[-0.26, 1.3, -0.3], [-0.26, 1.3, 0.3], 0.05]] };
const dips: ExAnim = {
  base: at({ drop: -0.44, lean: [6, 0], lh: [-0.26, 1.3, 0.02], rh: [0.26, 1.3, 0.02], le: [0, 0, -1], re: [0, 0, -1], lf: [-0.1, 0.72, -0.28], rf: [0.1, 0.72, -0.28], lk: [0, -0.3, 1], rk: [0, -0.3, 1] }),
  camera: SIDE, scene: DIP_BARS, view: VIEW_TALL,
  moves: [rep('dips', { drop: -0.16, lean: [20, 0], lf: [-0.1, 0.46, -0.3], rf: [0.1, 0.46, -0.3] }, 0.8)],
};
const lateral: ExAnim = {
  base: at({ lh: [-0.24, 0.86, 0.06], rh: [0.24, 0.86, 0.06], le: [0, -0.4, -1], re: [0, -0.4, -1] }), prop: 'dumbbells', camera: FRONT,
  moves: [rep('lateral', { lh: [-0.74, 1.36, 0.06], rh: [0.74, 1.36, 0.06], le: [0, -0.3, -1], re: [0, -0.3, -1] }, 0.8)],
};
const front: ExAnim = {
  base: at({ lh: [-0.2, 0.86, 0.08], rh: [0.2, 0.86, 0.08] }), prop: 'dumbbells', camera: SIDE,
  moves: [rep('front', { lh: [-0.2, 1.38, 0.58], rh: [0.2, 1.38, 0.58] }, 0.8)],
};

// ── Tirón ──
const PULL_BAR: Scene = { lines: [[[-0.6, 2.24, 0], [0.6, 2.24, 0], 0.045]] };
const pullup: ExAnim = {
  base: at({ drop: -0.27, lean: [-4, 0], lh: [-0.27, 2.24, 0], rh: [0.27, 2.24, 0], le: [-0.5, -1, 0], re: [0.5, -1, 0], lf: [-0.1, 0.52, -0.18], rf: [0.1, 0.52, -0.18], lk: [0, 0, 1], rk: [0, 0, 1], feet: [0, 0] }),
  camera: { yaw: -70, pitch: 4 }, scene: PULL_BAR, view: VIEW_TALL,
  moves: [rep('pullup', { drop: -0.72, lean: [-8, 0], lf: [-0.1, 0.97, -0.18], rf: [0.1, 0.97, -0.18] }, 0.9, 0.2)],
};
// Sentado: cadera a la altura del asiento, pies delante.
const SEAT: Scene = { lines: [[[0, 0.47, -0.2], [0, 0.47, 0.18], 0.1], [[0, 0.47, 0], [0, 0.04, 0], 0.05]] };
const SEATED = at({ drop: 0.4, lf: [-0.14, 0.07, 0.5], rf: [0.14, 0.07, 0.5], lk: [0, 1, 1], rk: [0, 1, 1] });
const pulldown: ExAnim = {
  base: { ...SEATED, lean: [-6, 0], lh: [-0.3, 1.66, 0.08], rh: [0.3, 1.66, 0.08], le: [-1, -0.5, 0], re: [1, -0.5, 0] }, camera: { yaw: -70, pitch: 4 },
  scene: { lines: [[[-0.45, 1.66, 0.08], [0.45, 1.66, 0.08], 0.04], ...SEAT.lines!] },
  moves: [rep('pulldown', { lean: [-12, 0], lh: [-0.3, 1.12, 0.16], rh: [0.3, 1.12, 0.16] }, 0.8)],
};
const seatedRow: ExAnim = {
  base: { ...SEATED, lean: [12, 0], lh: [-0.18, 0.8, 0.7], rh: [0.18, 0.8, 0.7], le: [0, -1, 0], re: [0, -1, 0] }, camera: SIDE, scene: SEAT,
  moves: [rep('row', { lean: [-6, 0], lh: [-0.2, 0.78, 0.22], rh: [0.2, 0.78, 0.22], le: [0, 0.3, -1], re: [0, 0.3, -1] }, 0.8)],
};
const ROW_BASE = at({ drop: 0.12, root: [0, 0, -0.12], lean: [55, 0], lh: [-0.22, 0.5, 0.34], rh: [0.22, 0.5, 0.34], le: [0, 0, -1], re: [0, 0, -1] });
const row: ExAnim = {
  base: ROW_BASE, prop: 'barbell', camera: SIDE,
  moves: [rep('row', { lh: [-0.22, 0.8, 0.14], rh: [0.22, 0.8, 0.14], le: [0, 1, -1], re: [0, 1, -1] }, 0.7)],
};
const curl: ExAnim = {
  base: at({ lh: [-0.2, 0.86, 0.06], rh: [0.2, 0.86, 0.06], le: [0, -1, -0.6], re: [0, -1, -0.6] }), prop: 'dumbbells', camera: SIDE,
  moves: [rep('curl', { lh: [-0.2, 1.32, 0.16], rh: [0.2, 1.32, 0.16] }, 0.8)],
};
const pushdown: ExAnim = {
  base: at({ lean: [8, 0], lh: [-0.1, 1.24, 0.26], rh: [0.1, 1.24, 0.26], le: [0, -1, -0.5], re: [0, -1, -0.5] }), camera: SIDE,
  scene: { lines: [[[0, 2.1, 0.42], [0, 1.24, 0.26], 0.015]] },
  moves: [rep('pushdown', { lh: [-0.1, 0.86, 0.2], rh: [0.1, 0.86, 0.2] }, 0.7)],
};

// ── Core y cuerpo entero ──
const crunch: ExAnim = {
  base: { ...ON_BACK, hands: 'neck', lh: [-0.12, 0.08, 0.05], rh: [0.12, 0.08, 0.05], le: [-1, 0, 0], re: [1, 0, 0] }, camera: SIDE, view: VIEW_LOW,
  moves: [rep('crunch', { lean: [-58, 0] }, 0.7, 0.2)],
};
const plank: ExAnim = {
  base: at({ drop: 0.62, lean: [80, 0], root: [0, 0, -0.08], lh: [-0.14, 0.06, 0.5], rh: [0.14, 0.06, 0.5], le: [0, -1, -0.3], re: [0, -1, -0.3], lf: [-0.1, 0.07, -0.95], rf: [0.1, 0.07, -0.95], lk: [0, -1, 0.2], rk: [0, -1, 0.2], feet: [0, 0] }),
  camera: SIDE, view: VIEW_LOW, rest: 0,
  moves: [{ id: 'plank', dur: 1.4, keys: [{ drop: 0.6 }, { drop: 0.62 }] }],
};
const twist: ExAnim = {
  base: at({ drop: 0.8, lean: [-38, 0], hands: 'neck', lh: [-0.04, -0.28, 0.3], rh: [0.04, -0.28, 0.3], le: [-1, -0.5, 0], re: [1, -0.5, 0], lf: [-0.12, 0.3, 0.5], rf: [0.12, 0.3, 0.5], lk: [0, 1, 0], rk: [0, 1, 0], feet: [0, 0] }),
  camera: { yaw: -40, pitch: 14 }, view: VIEW_LOW, rest: 0,
  moves: [{ id: 'twist', dur: 0.55, keys: [{ yaw: 38, lh: [0.14, -0.28, 0.24], rh: [0.2, -0.28, 0.18] }, { yaw: -38, lh: [-0.2, -0.28, 0.18], rh: [-0.14, -0.28, 0.24] }] }],
};
const carry: ExAnim = {
  base: at({ hands: 'neck', lh: [-0.25, -0.6, 0], rh: [0.25, -0.6, 0], le: [0, 0, -1], re: [0, 0, -1], lf: [-0.1, 0.07, 0.18], rf: [0.1, 0.07, -0.18] }),
  prop: 'dumbbells', camera: SIDE, rest: 0,
  moves: [{ id: 'carry', dur: 0.36, keys: [{ drop: 0.04, rf: [0.1, 0.2, 0], lf: [-0.1, 0.07, 0] }, { rf: [0.1, 0.07, 0.18], lf: [-0.1, 0.07, -0.18] }, { drop: 0.04, lf: [-0.1, 0.2, 0], rf: [0.1, 0.07, 0] }, { lf: [-0.1, 0.07, 0.18], rf: [0.1, 0.07, -0.18] }] }],
};
const ropes: ExAnim = {
  base: at({ drop: 0.2, lean: [18, 0], root: [0, 0, -0.05], hands: 'neck', lh: [-0.2, -0.45, 0.45], rh: [0.2, -0.45, 0.45], le: [-0.4, -1, 0], re: [0.4, -1, 0], lf: [-0.2, 0.07, 0.05], rf: [0.2, 0.07, -0.05], feet: [15, 15] }),
  camera: { yaw: -55, pitch: 8 }, rest: 0,
  moves: [{ id: 'ropes', dur: 0.24, keys: [{ lh: [-0.2, -0.18, 0.5], rh: [0.2, -0.62, 0.45] }, { lh: [-0.2, -0.62, 0.45], rh: [0.2, -0.18, 0.5] }] }],
};
const burpee: ExAnim = {
  base: at({}), camera: SIDE, view: [-1.2, -2.3, 2.4, 2.42], rest: 0.2,
  moves: [{
    id: 'burpee', dur: 0.36, hold: 0,
    keys: [
      { drop: 0.5, root: [0, 0, -0.12], lean: [55, 0], lh: [-0.22, 0.07, 0.38], rh: [0.22, 0.07, 0.38] },
      { ...PLANK_UP, root: [0, 0, -0.05], lh: [-0.22, 0.06, 0.38], rh: [0.22, 0.06, 0.38], lf: [-0.1, 0.07, -0.95], rf: [0.1, 0.07, -0.95], lk: [0, -1, 0.2], rk: [0, -1, 0.2] },
      { drop: 0.5, root: [0, 0, -0.12], lean: [55, 0], lh: [-0.22, 0.07, 0.38], rh: [0.22, 0.07, 0.38], lf: [-0.12, 0.07, 0], rf: [0.12, 0.07, 0], lk: [0, 0, 1], rk: [0, 0, 1] },
      { drop: -0.34, root: [0, 0, 0], lean: [0, 0], lh: [-0.22, 2.05, 0.05], rh: [0.22, 2.05, 0.05], lf: [-0.12, 0.4, 0], rf: [0.12, 0.4, 0] },
      { drop: 0.02, lh: [-0.2, 0.86, 0.04], rh: [0.2, 0.86, 0.04], lf: [-0.12, 0.07, 0], rf: [0.12, 0.07, 0] },
    ],
  }],
};
const shadow: ExAnim = { base: GUARD, moves: strikeMoves(['1', '2', '3', '2']) };

export const EXERCISE_ANIMS = { squat, lunge, hinge, bridge, jump, swing, bench, fly, pushup, climbers, ohp, dips, lateral, front, pullup, pulldown, seatedRow, row, curl, pushdown, crunch, plank, twist, carry, ropes, burpee, shadow } satisfies Record<string, ExAnim>;
export type ExAnimId = keyof typeof EXERCISE_ANIMS;
export const EXERCISE_LIST = Object.keys(EXERCISE_ANIMS) as ExAnimId[];

/** Nombre del ejercicio (en español) → su dibujo, si lo hay. El orden importa. */
const RULES: [RegExp, ExAnimId][] = [
  [/flexiones en (pica|vertical)|remo australiano|remo al mentón|curl (femoral|nórdico)|press francés|sobre la cabeza|fondos en banco|plancha lateral|cargada|arrancada|tirón/, 'shadow'],
  [/^dominadas|colgarse|trepa de cuerda/, 'pullup'],
  [/jalón/, 'pulldown'],
  [/remo en polea|remo en máquina|remo pecho apoyado \(máquina\)|remo unilateral en polea/, 'seatedRow'],
  [/^remo|peso muerto con remo/, 'row'],
  [/peso muerto(?! a una)/, 'hinge'],
  [/press banca|press inclinado con|press declinado con barra|press cerrado/, 'bench'],
  [/^aperturas/, 'fly'],
  [/^fondos/, 'dips'],
  [/^flexi/, 'pushup'],
  [/mountain climbers/, 'climbers'],
  [/press militar|press de hombro|press arnold|push press/, 'ohp'],
  [/elevaci[oó]n(es)? lateral/, 'lateral'],
  [/elevaciones frontales/, 'front'],
  [/^curl/, 'curl'],
  [/extensión de tríceps en polea|extensión en polea con cuerda|extensión unilateral en polea|pressdown/, 'pushdown'],
  [/sentadilla búlgara|^zancada|step-up/, 'lunge'],
  [/sentadilla con salto|salto al cajón|salto horizontal|saltos de rana|zancada con salto/, 'jump'],
  [/^sentadilla(?! (isométrica|a una pierna))|thruster/, 'squat'],
  [/hip thrust|puente de glúteo/, 'bridge'],
  [/balanceo con kettlebell/, 'swing'],
  [/paseo del granjero|paseo maleta/, 'carry'],
  [/^plancha$|plancha con toque/, 'plank'],
  [/^crunch$|abdominales en v|sit-up/, 'crunch'],
  [/olas (alternas|dobles)|latigazo con cuerdas|círculos con cuerdas/, 'ropes'],
  [/^burpee|sprawl/, 'burpee'],
  [/sombra con mancuernas/, 'shadow'],
];

/** El instante en que un dibujo está en su postura más clara: para una imagen quieta. */
export const peakAt = (a: ExAnim) => 0.5 + (a.moves[0]?.dur ?? 0) - 0.001;

/** El dibujo de un ejercicio, o null si no lo tiene. */
export function exerciseAnim(nameEs: string): ExAnim | null {
  const n = nameEs.trim().toLowerCase();
  const hit = RULES.find(([re]) => re.test(n));
  // La primera regla agrupa los que NO tienen dibujo fiable (salvo la sombra).
  if (!hit || (hit[1] === 'shadow' && !/sombra/.test(n))) return null;
  return EXERCISE_ANIMS[hit[1]];
}
