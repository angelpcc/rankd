// Movilidad y estiramientos para la figura: los 46 de la biblioteca. Cada uno
// hace justo lo que dice su explicación (pages/mi-esquina/lib/mobility.ts).
import { ALL_FOURS, arms, at, elbows, feet, flip, fours, FRONT, HANG_STILL, kneelFall, KNEELING, ON_BACK, onToes, rep, SEATED, stretch, torso, walk, type ExAnim } from './kit';
import { solve, unit, type Camera, type Pose, type V3 } from './rig';
import { post, PULL_BAR, SEAT } from './machines';
import { beam, mat, roller, wall, type Thing } from './things';
import type { View } from './fit';

const D = Math.PI / 180;
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const go = (a: V3, d: V3, k: number): V3 => [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + d[2] * k];

/** Vueltas en un sentido y luego en el otro. `at`: la postura según el ángulo y lo que lleva andado (0 a 1); `secs`: lo que dura una vuelta. */
function circles(id: string, turn: (a: number, k: number) => Partial<Pose>, secs: number, turns = 2, points = 6): Pick<ExAnim, 'moves' | 'rest'> {
  const there = Array.from({ length: turns * points + 1 }, (_, i) => turn((i / points) * 2 * Math.PI, i / (turns * points)));
  return { rest: 0, moves: [{ id, dur: secs / points, loop: true, keys: [...there, ...there.slice(1, -1).reverse()] }] };
}

/** Un sitio encima del muslo, a la altura `k` (0 = cadera, 1 = rodilla), y hacia dónde va el muslo. */
function overThigh(hip: V3, knee: V3, k: number): [V3, V3] {
  const d = unit(sub(knee, hip));
  return [go(go(hip, sub(knee, hip), k), unit([0, d[2], -d[1]]), 0.088), d];
}
/** Las manos descansando en los muslos, estén como estén las piernas. */
function onThighs(p: Pose, k = 0.52): Pose {
  const j = solve(p), [lh, lw] = overThigh(j.lhip, j.lk, k), [rh, rw] = overThigh(j.rhip, j.rk, k);
  return { ...p, hands: 'world', lh, rh, lw, rw, le: [-1, 0, -0.6], re: [1, 0, -0.6] };
}
/** Las palmas juntas delante del pecho: [alto, delante] desde el cuello. */
const palms = (y: number, z: number): Partial<Pose> => ({ hands: 'torso', ...arms([0.022, y, z], [0.7, -1, 0]), lw: [0, 1, 0.25], rw: [0, 1, 0.25], lthumb: [0, 0, -1], rthumb: [0, 0, -1] });
/** Las manos en la cintura. */
const ON_HIPS: Partial<Pose> = { hands: 'world', lh: [-0.215, 1.01, 0.01], rh: [0.215, 1.01, 0.01], le: [-1, 0, -0.25], re: [1, 0, -0.25], lw: [0.45, -0.35, 0.85], rw: [-0.45, -0.35, 0.85], lthumb: [-0.3, -0.3, -1], rthumb: [0.3, -0.3, -1] };

// ── Cuello: de cerca ──
const CLOSE: View = [-0.62, -1.95, 1.24, 1.02];
const SITTING: View = [-0.62, -1.56, 1.24, 1.12];
const neckRotations: ExAnim = {
  base: torso({}), camera: FRONT, view: CLOSE, rest: 0.2, work: { neck: 2, traps: 1 },
  moves: [{ id: 'neck', dur: 1.2, hold: 0.25, keys: [{ look: 56 }] }, { id: 'neck', dur: 1.1, keys: [{}] }, { id: 'neck', dur: 1.2, hold: 0.25, back: 1.1, keys: [{ look: -56 }] }],
};
const chinTuck: ExAnim = {
  base: torso({ chin: -0.015 }), camera: { yaw: -76, pitch: 4 }, view: [-0.62, -1.95, 1.24, 0.9], rest: 0.4, work: { neck: 2, traps: 1 },
  moves: [rep('neck', { chin: 0.055, nod: [5, 0] }, 0.8, 2)],
};
/** Sentado, con las manos en los muslos. */
const SIT: Pose = { ...SEATED, lean: [0, 0], ...arms([0.15, -0.43, 0.32], [1, -0.6, 0]) };
const neckBend: ExAnim = {
  base: SIT, camera: FRONT, view: SITTING, scene: SEAT, rest: 0.2, work: { neck: 2, traps: 1 },
  moves: [{ id: 'neck', dur: 1, hold: 1, keys: [{ nod: [0, 30] }] }, { id: 'neck', dur: 0.9, keys: [{}] }, { id: 'neck', dur: 1, hold: 1, back: 0.9, keys: [{ nod: [0, -30] }] }],
};
// Una mano agarra el asiento para que el hombro no suba; la otra solo pesa.
const GRAB: Partial<Pose> = { lh: [-0.25, -0.59, -0.02], le: [-0.3, 0, -1], lw: [0.2, -1, 0] };
/** La cabeza inclinada `deg` grados hacia su derecha, con la mano derecha por encima. */
const handOnHead = (deg: number): Partial<Pose> => {
  const s = Math.sin(deg * D), c = Math.cos(deg * D);
  return { nod: [0, deg], rh: [s * 0.325 + c * 0.06, c * 0.325 - s * 0.06, 0.01], re: [1, 0.15, 0.1], rw: [-c - s * 0.3, s - c * 0.3, 0], rthumb: [0, 0, -1] };
};
const neckStretch: ExAnim = {
  base: { ...SIT, ...GRAB, rthumb: [-1, 0, 0] }, camera: FRONT, view: SITTING, scene: SEAT, work: { 'neck-l': 2, 'traps-l': 2 },
  ...stretch('neck', handOnHead(27), handOnHead(34), 1.7),
};
const trapStretch: ExAnim = {
  base: { ...SIT, ...GRAB }, camera: { yaw: 150, pitch: 14 }, view: SITTING, scene: SEAT, work: { 'traps-l': 2, 'neck-l': 2 },
  ...stretch('neck', { nod: [30, 15], look: 42 }, { nod: [39, 19] }),
};

// ── Hombro ──
// De pequeños a grandes hacia delante, y de grandes a pequeños hacia atrás.
const armCircles: ExAnim = {
  base: at({ lh: [-0.74, 1.42, 0.06], rh: [0.74, 1.42, 0.06], le: [0, -1, -0.3], re: [0, -1, -0.3], lthumb: [0, 0, 1], rthumb: [0, 0, 1] }), camera: { yaw: -44, pitch: 9 }, work: { 'delt-side': 2, 'delt-front': 1, 'delt-rear': 1, traps: 1 },
  ...circles('arm-circles', (a, k) => { const r = 0.07 + 0.2 * k, x = 0.19 + Math.sqrt(0.555 ** 2 - r * r), y = 1.42 + r * Math.cos(a), z = 0.03 + r * Math.sin(a); return { lh: [-x, y, z], rh: [x, y, z] }; }, 0.95, 3),
};
/** Brazos estirados y muy abiertos, `deg` grados hacia arriba: 0 abajo, 180 en el techo, 300 detrás. */
const stick = (deg: number): Partial<Pose> => elbows(deg, 42, 3);
const passThroughs: ExAnim = {
  base: torso({ ...stick(18) }), camera: { yaw: -52, pitch: 7 }, scene: [{ t: 'bar' }], hands: 'fist', rest: 0.2, peak: 1, work: { pec: 2, 'delt-front': 2, lats: 1 },
  moves: [{ id: 'pass-throughs', dur: 0.55, flow: true, hold: 0.25, keys: [stick(100), stick(178), stick(240), stick(294)] }, { id: 'pass-throughs', dur: 0.55, flow: true, keys: [stick(240), stick(178), stick(100), {}] }],
};
const wallSlides: ExAnim = {
  base: at({ lh: [-0.4, 1.55, -0.06], rh: [0.4, 1.55, -0.06], le: [-1, -1, 0], re: [1, -1, 0], lw: [0, 1, 0], rw: [0, 1, 0] }), camera: { yaw: -20, pitch: 6 }, scene: [wall('z', -0.16, { from: -0.78, to: 0.78, h: 2.34 })], rest: 0.1, work: { 'delt-side': 2, serratus: 2, traps: 1 },
  moves: [{ id: 'wall-slides', dur: 1.3, hold: 0.4, back: 1.2, keys: [{ lh: [-0.28, 1.99, -0.06], rh: [0.28, 1.99, -0.06], le: [-1, -0.4, 0], re: [1, -0.4, 0] }] }],
};
// Codo clavado al costado; el dorso de la mano llega a la pared. De espaldas, que es donde se ve lo que trabaja.
const wallRotation: ExAnim = {
  base: torso({ rh: [0.04, -0.34, 0.24], re: [0, -1, 0], rthumb: [0, 1, 0], lh: [-0.21, -0.5, 0.08], le: [-1, 0.2, -0.3] }), camera: { yaw: -165, pitch: 14 }, scene: [wall('x', 0.56, { from: -0.5, to: 0.8 })], work: { 'delt-rear-r': 2, 'delt-side-r': 1, rhomboids: 1 },
  moves: [rep('wall-rotation', { rh: [0.4, -0.34, 0.18], re: [0, -1, 0] }, 1, 1.4)],
};
const crossBody: ExAnim = {
  base: torso({ lh: [0.2, -0.04, 0.39], le: [-0.2, -1, 0], lthumb: [0, 1, 0], rh: [0.03, -0.14, 0.29], re: [1, -0.9, 0.2], rw: [-0.4, 0.9, -0.1], rthumb: [1, 0, 0.2] }), camera: { yaw: 30, pitch: 6 }, view: [-0.66, -1.86, 1.32, 1.1], work: { 'delt-rear-l': 2, 'delt-side-l': 1, 'rhomboids-l': 1 },
  ...stretch('cross-body', { lh: [0.3, -0.05, 0.28], rh: [0.03, -0.13, 0.2] }, { lh: [0.32, -0.05, 0.25], rh: [0.035, -0.125, 0.175] }),
};
/** El codo izquierdo hacia el techo y la derecha encima de él, llevándolo hacia dentro. */
const elbowUp = (pole: V3, hand: V3): Pose => {
  const p = torso({ lh: hand, le: pole }), { le, neck } = solve(p);
  return { ...p, rh: [le[0] - neck[0] + 0.075, le[1] - neck[1] + 0.045, le[2] - neck[2] + 0.01], re: [1, 0.3, 0.15], rw: [-0.92, -0.3, 0], rthumb: [0, 0, -1] };
};
const tricepsStretch: ExAnim = {
  base: elbowUp([-0.42, 1, 0.02], [-0.04, 0.08, -0.14]), camera: { yaw: 26, pitch: 6 }, view: [-0.66, -1.98, 1.32, 1.1], work: { 'triceps-l': 2, 'lats-l': 1 },
  ...stretch('triceps-stretch', elbowUp([-0.18, 1, 0.05], [0, 0.03, -0.17]), elbowUp([-0.02, 1, -0.08], [0.02, 0, -0.17])),
};
const DOOR: Thing[] = ([[[0.56, 0, 0.05], [0.56, 2.14, 0.05]], [[-0.62, 0, 0.05], [-0.62, 2.14, 0.05]], [[-0.66, 2.1, 0.05], [0.6, 2.1, 0.05]]] as const).map(([a, b]) => beam([...a], [...b], 0.09, 0.11, { wood: true }));
const doorway: ExAnim = {
  base: torso({ hands: 'world', rh: [0.47, 1.68, 0.06], re: [1, -1, 0], rw: [0, 1, 0.1], lh: [-0.24, 0.87, 0.06], le: [0, 0, -1], rf: [0.12, 0.07, 0.26], lf: [-0.12, 0.07, -0.18], root: [0, 0, 0.02] }), camera: { yaw: -34, pitch: 7 }, scene: DOOR, work: { 'pec-r': 2, 'delt-front-r': 2, 'biceps-r': 1 },
  ...stretch('doorway', { yaw: -26, hip: -12, root: [0, 0, 0.13], lh: [-0.26, 0.87, 0.0] }, { yaw: -34, hip: -16, root: [0, 0, 0.16] }),
};

// ── Espalda ──
const FLOOR: Camera = { yaw: -80, pitch: 13 };
const FOURS_MAT = mat(-0.78, 0.74);
const catCow: ExAnim = {
  base: ALL_FOURS, camera: FLOOR, scene: [FOURS_MAT], rest: 0, work: { erectors: 2, abs: 1, traps: 1 },
  moves: [{ id: 'cat-cow', dur: 1.3, hold: 0, back: 0.8, keys: [{ ...fours(0, 0.6), arch: [0.05, 0.055], nod: [40, 0] }, { ...fours(0, 0.55), arch: [-0.045, -0.03], nod: [-36, 0] }] }],
};
const thoracicCat: ExAnim = {
  base: ALL_FOURS, camera: FLOOR, scene: [FOURS_MAT], rest: 0, work: { rhomboids: 2, traps: 2, erectors: 1 },
  moves: [{ id: 'cat-cow', dur: 1.1, back: 0.7, keys: [{ ...fours(0, 0.6), arch: [0, 0.065], nod: [22, 0] }, { ...fours(0, 0.555), arch: [0, -0.035], nod: [-20, 0] }] }],
};
// De lado: las rodillas no se mueven, el brazo de arriba abre como un libro.
const openBook: ExAnim = {
  base: at({ axis: 'body', drop: 0.74, lean: [0, 91], lf: [-0.42, 0.2, 0.4], rf: [-0.42, 0.07, 0.4], lk: [0.4, 0, 1], rk: [0.4, 0, 1], lt: [-0.3, 0, 1], rt: [-0.3, 0, 1], rh: [0.45, 0.05, 0.56], lh: [0.45, 0.14, 0.56], le: [0.3, 1, 0], re: [1, 0.25, 0], lw: [0.05, -0.05, 1], rw: [0.05, -0.02, 1] }), camera: { yaw: 8, pitch: 44 }, scene: [mat(-0.42, 0.62, 1.5, 0.08)], peak: 1, work: { obliques: 2, 'pec-l': 2, rhomboids: 1 },
  moves: [
    { id: 'open-book', dur: 0.95, flow: true, hold: 1.4, keys: [{ yaw: -34, look: -24, lh: [0.46, 0.8, 0.06], le: [0.5, 0, -1], lw: [0.1, 1, 0] }, { yaw: -80, look: -56, lh: [0.5, 0.1, -0.62], le: [0.6, -0.6, 0], lw: [0.15, -0.1, -1] }] },
    { id: 'open-book', dur: 0.95, flow: true, keys: [{ yaw: -34, look: -24, lh: [0.46, 0.8, 0.06], le: [0.5, 0, -1], lw: [0.1, 1, 0] }, {}] },
  ],
};
// La cadera en el suelo y la espalda apoyada encima del rodillo: solo se dobla lo de arriba.
const foamRoller: ExAnim = {
  base: torso({ ...ON_BACK, hands: 'torso', lean: [-58, 0], nod: [14, 0], ...arms([0.12, 0.17, -0.05], [1, 0.4, 0.3]) }), camera: { yaw: -76, pitch: 12 }, scene: [mat(-0.95, 0.68), roller([-0.25, 0.07, -0.3], [0.25, 0.07, -0.3], 0.07)], work: { pec: 2, erectors: 2, abs: 1, traps: 1 },
  moves: [rep('foam-roller', { lean: [-66, 0], arch: [0, -0.075], nod: [-24, 0] }, 1.3, 1.4)],
};
// La cadera va a los talones y los brazos se alargan.
const childsPose: ExAnim = {
  base: ALL_FOURS, camera: { yaw: -78, pitch: 15 }, scene: [mat(-0.78, 0.86)], work: { lats: 2, erectors: 2, glutes: 1 },
  ...stretch('childs-pose', { ...kneelFall(-68), root: [0, 0, -0.522], lean: [84, 0], arch: [0.015, 0.02], nod: [44, 0], lh: [-0.2, 0.05, 0.53], rh: [0.2, 0.05, 0.53] }, { ...kneelFall(-70), root: [0, 0, -0.528], lean: [88, 0], nod: [42, 0], lh: [-0.2, 0.05, 0.55], rh: [0.2, 0.05, 0.55] }, 2.2, { ...kneelFall(-36), root: [0, 0, -0.367], lean: [80, 0], arch: [0.01, 0.01], nod: [16, 0], lh: [-0.19, 0.06, 0.46], rh: [0.19, 0.06, 0.46] }),
};
// El codo contrario hace de tope por fuera de la rodilla.
const spinalTwist: ExAnim = {
  base: at({ drop: 0.83, lean: [-3, 0], yaw: 16, look: 8, lf: [-0.1, 0.08, 0.88], lk: [0, 1, 0], lt: [0, 1, 0.25], rf: [-0.24, 0.07, 0.4], rk: [0, 1, 0], lh: [0.05, 0.68, 0.36], le: [0.1, -1, 0.1], lw: [0.1, 1, 0.2], rh: [0.24, 0.06, -0.3], re: [0.4, 0, -1], rw: [0.3, -0.2, -1] }), camera: { yaw: -46, pitch: 14 }, scene: [mat(-0.5, 1.02)], work: { obliques: 2, 'glutes-r': 2, erectors: 1 },
  ...stretch('spinal-twist', { yaw: 44, look: 40, lh: [0.1, 0.69, 0.32], rh: [0.13, 0.06, -0.37] }, { yaw: 52, look: 48, lh: [0.11, 0.69, 0.3], rh: [0.11, 0.06, -0.38] }),
};
// Se suelta el hombro: sube hacia la oreja y el cuerpo baja.
const latHang: ExAnim = {
  ...HANG_STILL, camera: { yaw: -146, pitch: 4 }, scene: PULL_BAR, hands: 'fist', work: { lats: 2, 'delt-rear': 1, forearm: 1 },
  ...stretch('hang', { drop: -0.165, shrug: 0.05 }, { drop: -0.152, shrug: 0.063 }),
};

// ── Cadera ──
/** La pierna derecha arriba, abierta `out` grados hacia fuera. */
const kneeUp = (thigh: number, out: number, bend: number): Partial<Pose> => ({ rf: [thigh, out, bend] });
const hipCircles: ExAnim = {
  base: at({ ...ON_HIPS, legs: 'angle-r', rf: [2, 6, 6], root: [-0.03, 0, 0] }), camera: { yaw: -34, pitch: 9 }, rest: 0.2, peak: 1, work: { 'hip-flexors-r': 2, 'glute-med-r': 2, 'quads-r': 1, 'adductors-r': 1 },
  moves: [
    { id: 'hip-circles', dur: 0.6, flow: true, hold: 0.25, keys: [kneeUp(86, 4, 96), kneeUp(84, 52, 98), kneeUp(72, 92, 96)] },
    { id: 'hip-circles', dur: 0.6, flow: true, keys: [kneeUp(84, 52, 98), kneeUp(86, 4, 96), {}] },
  ],
};
// La mano contraria al suelo y el pecho se abre hacia la pierna de delante.
const LUNGE = at({ axis: 'body', drop: 0.46, lean: [58, 0], rf: [0.13, 0.07, 0.5], rk: [0, 0.4, 1], lf: onToes(-0.12, 0.02, -0.52, -50), toes: [-50, 0], lk: [0, -0.4, 1], lh: [-0.06, 0.06, 0.46], rh: [0.2, 0.1, 0.44], le: [-0.4, 0, -1], re: [0.4, 0, -1], lw: [0, -0.1, 1], nod: [-10, 0] });
const opened = (yaw: number): Partial<Pose> => { const p = { ...LUNGE, yaw }, { rs } = solve(p); return { yaw, look: yaw * 0.6, rh: [rs[0] + 0.04, rs[1] + 0.565, rs[2] - 0.04], re: [1, 0, 0], rw: [0.05, 1, -0.05] }; };
const lungeRotation: ExAnim = {
  base: LUNGE, camera: { yaw: -58, pitch: 10 }, rest: 0.2, peak: 1, work: { obliques: 2, 'hip-flexors-l': 2, 'glutes-r': 1, 'pec-r': 1 },
  moves: [{ id: 'lunge-rotation', dur: 0.75, flow: true, hold: 1.2, keys: [{ ...opened(38), rh: [0.42, 0.72, 0.34], rw: [0.4, 0.8, 0.1] }, opened(78)] }, { id: 'lunge-rotation', dur: 0.75, flow: true, keys: [{ ...opened(38), rh: [0.42, 0.72, 0.34], rw: [0.4, 0.8, 0.1] }, {}] }],
};
const deepSquat: ExAnim = {
  base: at({ ...palms(-0.16, 0.26), ...feet([0.21, 0.07, 0], [0.5, 0.2, 1]), feet: [22, 22] }), camera: { yaw: -42, pitch: 9 }, work: { adductors: 2, glutes: 2, quads: 1 },
  ...stretch('deep-squat', { ...palms(0.05, 0.31), drop: 0.63, root: [0, 0, -0.2], lean: [30, 0], nod: [-22, 0] }, { drop: 0.66, root: [0, 0, -0.205], lk: [-0.62, 0.2, 1], rk: [0.62, 0.2, 1] }, 1.8),
};
const swing = (front: number, side: number, bend: number): Partial<Pose> => ({ rf: [front, side, bend] });
const legSwings: ExAnim = {
  base: at({ ...ON_HIPS, lh: [-0.52, 1.18, 0.1], le: [-0.2, -1, -0.2], lw: [-1, 0.1, 0], lthumb: [0, 1, 0], legs: 'angle-r', rf: [2, 6, 6], root: [-0.03, 0, 0] }), camera: { yaw: -58, pitch: 8 }, scene: post(-0.6, 0.1, 1.9), hands: 'fist', rest: 0.2, peak: 0, work: { 'hamstrings-r': 2, 'hip-flexors-r': 2, 'glutes-r': 1, 'adductors-r': 1 },
  moves: [
    { id: 'leg-swings', dur: 0.52, flow: true, keys: [swing(56, 2, 14), swing(-24, 2, 28), swing(66, 2, 12), swing(-28, 2, 30), swing(70, 2, 12), {}] },
    { id: 'leg-swings', dur: 0.46, flow: true, keys: [swing(40, 88, 4), swing(16, 0, 10), swing(34, -56, 8), swing(16, 0, 10), swing(46, 88, 4), swing(16, 0, 10), swing(36, -58, 8), {}] },
  ],
};
/** 90/90: una pierna doblada delante y la otra a un lado, las dos en el suelo. */
const NINETY: Partial<Pose> = { drop: 0.81, lf: [0.12, 0.08, 0.5], lk: [-1, 0.05, 0.25], lt: [1, 0, 0.3], rf: [0.52, 0.08, -0.34], rk: [1, 0, 0.8], rt: [0.2, 0, -1] };
const SIT_BACK: Partial<Pose> = { lean: [-12, 0], lh: [-0.3, 0.05, -0.34], rh: [0.3, 0.05, -0.34], le: [-0.4, 0, -1], re: [0.4, 0, -1], lw: [-0.3, -0.1, -1], rw: [0.3, -0.1, -1] };
const KNEES_UP: Partial<Pose> = { drop: 0.81, ...feet([0.3, 0.07, 0.42], [0.35, 1, 0]), lt: [-0.3, -0.35, 1], rt: [0.3, -0.35, 1] };
const NINETY_MAT = mat(-0.56, 0.72, 1.3);
const switch90: ExAnim = {
  base: at({ ...NINETY, ...SIT_BACK }), camera: { yaw: -16, pitch: 24 }, scene: [NINETY_MAT], rest: 0.4, peak: -1, work: { glutes: 2, 'glute-med': 2, 'hip-flexors': 1, adductors: 1 },
  moves: [{ id: 'switch-90', dur: 0.8, flow: true, hold: 0.4, keys: [KNEES_UP, flip(at({ ...NINETY, ...SIT_BACK }))] }, { id: 'switch-90', dur: 0.8, flow: true, keys: [KNEES_UP, {}] }],
};
const hold90: ExAnim = {
  base: at({ ...NINETY, lean: [6, 0], lh: [-0.26, 0.06, 0.4], rh: [0.26, 0.06, 0.4], le: [-1, 0.2, -0.3], re: [1, 0.2, -0.3], lw: [0, -0.1, 1], rw: [0, -0.1, 1] }), camera: { yaw: 62, pitch: 18 }, scene: [NINETY_MAT], work: { 'glutes-l': 2, 'glute-med-l': 2, 'hamstrings-l': 1 },
  ...stretch('hold-90', { lean: [42, 0], nod: [-4, 0], lh: [-0.26, 0.06, 0.6], rh: [0.26, 0.06, 0.6] }, { lean: [50, 0], nod: [-4, 0], lh: [-0.26, 0.06, 0.66], rh: [0.26, 0.06, 0.66] }, 1.8),
};
const butterfly: ExAnim = {
  base: at({ drop: 0.82, lean: [6, 0], lh: [-0.05, 0.1, 0.34], rh: [0.05, 0.1, 0.34], le: [-1, 0, 0], re: [1, 0, 0], lf: [-0.04, 0.07, 0.34], rf: [0.04, 0.07, 0.34], lk: [-1, 0.45, 0.2], rk: [1, 0.45, 0.2], feet: [70, 70] }), camera: { yaw: -22, pitch: 16 }, scene: [mat(-0.42, 0.62, 1.2)], work: { adductors: 2 },
  ...stretch('butterfly', { lean: [18, 0], lk: [-1, 0.12, 0.2], rk: [1, 0.12, 0.2] }, { lean: [24, 0], lk: [-1, 0.03, 0.2], rk: [1, 0.03, 0.2] }),
};
const pigeon: ExAnim = {
  base: at({ drop: 0.77, lean: [6, 0], lf: [0.2, 0.08, 0.32], lk: [-1, 0.05, 0.6], lt: [1, 0, 0.3], rf: [0.13, 0.08, -0.87], rk: [0, -1, 0.1], rt: [0, -0.2, -1], lh: [-0.24, 0.06, 0.42], rh: [0.24, 0.06, 0.42], le: [-0.6, 0.2, -1], re: [0.6, 0.2, -1], lw: [0, -0.1, 1], rw: [0, -0.1, 1] }), camera: { yaw: 66, pitch: 15 }, scene: [mat(-1.08, 0.98, 0.72)], work: { 'glutes-l': 2, 'glute-med-l': 2, 'hip-flexors-r': 2, 'quads-r': 1 },
  ...stretch('pigeon', { lean: [46, 0], nod: [-4, 0], lh: [-0.24, 0.06, 0.7], rh: [0.24, 0.06, 0.7] }, { lean: [56, 0], nod: [-4, 0], lh: [-0.24, 0.06, 0.77], rh: [0.24, 0.06, 0.77] }, 1.9),
};
const hipFlexor: ExAnim = {
  // Rodilla de atrás en el suelo. Primero mete la pelvis, luego avanza, y ahí se
  // queda respirando: en cada respiración cede un poco más. Vuelve despacio.
  base: at({ drop: 0.43, lean: [3, 0], arch: [-0.014, 0], lf: [-0.12, 0.07, 0.45], rf: [0.12, 0.068, -0.44], lk: [0, 0.4, 1], rk: [0, -1, 0.16], rt: [0, -0.29, -1], hands: 'world', lh: [-0.18, 0.62, 0.36], rh: [-0.03, 0.63, 0.35], le: [-1, -0.3, -0.35], re: [1, -0.3, -0.45] }),
  camera: { yaw: -72, pitch: 9 }, scene: [mat(-0.72, 0.72)], rest: 0.5, peak: 1, work: { 'hip-flexors-r': 2, 'quads-r': 2, 'glutes-r': 1 },
  moves: [{
    id: 'hip-flexor', flow: true, dur: 1.5, times: [0.8, 1.5, 1.5, 1.5], back: 1.4,
    keys: [
      { lean: [-1, 0], arch: [0.012, 0] },
      { lean: [-4, 0], arch: [0.012, 0], root: [0, 0, 0.13], drop: 0.462, lh: [-0.18, 0.6, 0.45], rh: [-0.03, 0.61, 0.44] },
      { lean: [-6, 0], arch: [0.012, 0], root: [0, 0, 0.128], drop: 0.456, lh: [-0.18, 0.605, 0.45], rh: [-0.03, 0.615, 0.44] },
      { lean: [-4, 0], arch: [0.012, 0], root: [0, 0, 0.145], drop: 0.468, lh: [-0.18, 0.595, 0.46], rh: [-0.03, 0.605, 0.45] },
    ],
  }],
};
// Un tobillo sobre la otra rodilla; las manos tiran del muslo de abajo.
const four = (thigh: number): Pose => {
  const p = at({ drop: 0.83, lean: [-92, 0], legs: 'angle-r', rf: [thigh, 4, 92], lk: [-1, 0.5, 0.2], lt: [0.6, 0.6, 0.2] });
  const { rk, rhip } = solve(p), m = (k: number, x: number): V3 => [rhip[0] + (rk[0] - rhip[0]) * k + x, rhip[1] + (rk[1] - rhip[1]) * k - 0.03, rhip[2] + (rk[2] - rhip[2]) * k - 0.02];
  return { ...p, lf: [rk[0] + 0.07, rk[1] - 0.02, rk[2] - 0.12], lh: m(0.62, -0.08), rh: m(0.62, 0.1), le: [-1, 0, 0], re: [1, 0, 0] };
};
const figureFour: ExAnim = { base: four(140), camera: { yaw: 56, pitch: 17 }, scene: [mat(-0.84, 0.92)], work: { 'glutes-l': 2, 'glute-med-l': 2, 'hamstrings-l': 1 }, ...stretch('figure-four', four(158), four(166)) };

// ── Rodilla ──
/** Las manos en las rodillas, estén donde estén. */
const onKnees = (p: Pose): Pose => { const { lk, rk } = solve(p); return { ...p, lh: [lk[0] - 0.02, lk[1] + 0.07, lk[2] + 0.02], rh: [rk[0] + 0.02, rk[1] + 0.07, rk[2] + 0.02], le: [-1, 0, 0.2], re: [1, 0, 0.2] }; };
const kneeRound = (x: number, z: number) => onKnees(at({ ...feet([0.06, 0.07, 0]), drop: 0.17, lean: [46, 0], nod: [-20, 0], root: [x, 0, -0.14 + z], lk: [x * 6, 0, 1], rk: [x * 6, 0, 1] }));
const kneeCircles: ExAnim = { base: kneeRound(0, 0), camera: { yaw: -38, pitch: 10 }, work: { quads: 2, calves: 1 }, ...circles('knee-circles', (a) => kneeRound(0.06 * Math.sin(a), 0.05 * Math.cos(a)), 1.7) };

// ── Piernas ──
/** Tumbado boca arriba con las dos piernas al techo: solo baja la derecha. */
const LEGS_UP = at({ drop: 0.83, lean: [-90, 0], root: [0, 0, 0.1], lh: [-0.26, 0.05, -0.05], rh: [0.26, 0.05, -0.05], le: [-1, 0, 0], re: [1, 0, 0], lw: [0, 0, 1], rw: [0, 0, 1], legs: 'angle', lf: [177, 0, 4], rf: [177, 0, 4] });
const hamstringLower: ExAnim = {
  base: LEGS_UP, camera: { yaw: -80, pitch: 10 }, scene: [mat(-0.78, 1.06)], rest: 0.3, work: { hamstrings: 2, 'hip-flexors-r': 1, abs: 1 },
  moves: [{ id: 'hamstring-lower', dur: 1.7, hold: 0.4, back: 1.4, keys: [{ rf: [98, 0, 4] }] }],
};
/** Las dos manos sobre el muslo derecho. */
const holdThigh = (p: Pose, k: number): Pose => { const { rhip, rk } = solve(p), [c, d] = overThigh(rhip, rk, k); return { ...p, lh: go(c, [-1, 0, 0], 0.05), rh: go(c, [1, 0, 0], 0.045), lw: unit(go(d, [1, 0, 0], 0.15)), rw: unit(go(d, [-1, 0, 0], 0.15)), le: [-1, 0, -0.4], re: [1, 0, -0.4] }; };
// La espalda recta: se dobla solo por la cadera. El talón de delante apoyado, con la punta arriba.
const HINGE: Partial<Pose> = { rf: [0.12, 0.075, 0.42], rk: [0, 0.4, 1], toes: [0, 34], lf: [-0.12, 0.07, -0.1], lk: [0, 0, 1], drop: 0.135, root: [0, 0, -0.12] };
const standingHamstring: ExAnim = {
  base: holdThigh(at({ ...HINGE, lean: [24, 0] }), 0.42), camera: { yaw: -112, pitch: 9 }, work: { 'hamstrings-r': 2, 'calves-r': 1, 'glutes-r': 1 },
  ...stretch('standing-hamstring', holdThigh(at({ ...HINGE, root: [0, 0, -0.14], drop: 0.145, lean: [50, 0], nod: [-10, 0] }), 0.72), holdThigh(at({ ...HINGE, root: [0, 0, -0.145], drop: 0.15, lean: [57, 0], nod: [-10, 0] }), 0.8)),
};
/** De pie sobre la izquierda, con la rodilla derecha doblada `bend` grados y la mano en el empeine. */
const heelBack = (bend: number, knee: number): Partial<Pose> => {
  const a = (180 - bend + knee) * D, t = knee * D, k: V3 = [0.115, 0.95 - 0.46 * Math.cos(t), -0.46 * Math.sin(t)], f: V3 = [0.12, k[1] + 0.45 * Math.cos(a), k[2] - 0.45 * Math.sin(a)];
  return { rf: f, rk: [0, -1, 0.35], rh: [0.17, f[1] + 0.05, f[2] - 0.045], re: [0.3, 0, -1], rw: [-0.1, -0.75, -0.3] };
};
const standingQuad: ExAnim = {
  base: at({ ...ON_HIPS, root: [-0.02, 0, 0], ...heelBack(118, -4) }), camera: { yaw: -82, pitch: 6 }, work: { 'quads-r': 2, 'hip-flexors-r': 2 },
  ...stretch('standing-quad', { ...heelBack(140, 3), arch: [0.01, 0] }, { ...heelBack(147, 6), arch: [0.012, 0] }),
};
/** Las palmas en una pared que está a `z`. */
const onWall = (z: number, y = 1.36): Partial<Pose> => ({ lh: [-0.2, y, z - 0.035], rh: [0.2, y, z - 0.035], le: [-0.7, -1, 0], re: [0.7, -1, 0], lw: [0, 1, 0.12], rw: [0, 1, 0.12] });
const wallCalf: ExAnim = {
  base: at({ ...onWall(0.72), lean: [14, 0], root: [0, 0, -0.05], drop: 0.07, lf: [-0.12, 0.07, 0.2], rf: [0.12, 0.07, -0.42], rk: [0, 0, 1] }), camera: { yaw: -98, pitch: 7 }, scene: [wall('z', 0.72)], work: { 'calves-r': 2, 'hamstrings-r': 1 },
  ...stretch('wall-calf', { lean: [20, 0], root: [0, 0, 0.05], drop: 0.108 }, { lean: [23, 0], root: [0, 0, 0.078], drop: 0.125 }),
};
const soleus: ExAnim = {
  base: at({ ...onWall(0.68), lean: [10, 0], root: [0, 0, 0], drop: 0.05, lf: [-0.12, 0.07, 0.2], rf: [0.12, 0.07, -0.27] }), camera: { yaw: -98, pitch: 7 }, scene: [wall('z', 0.68)], work: { 'calves-r': 2, 'tibialis-r': 1 },
  ...stretch('soleus', { lean: [13, 0], drop: 0.17, root: [0, 0, 0.02] }, { lean: [14, 0], drop: 0.2, root: [0, 0, 0.035] }),
};
// El peso a un lado y la otra pierna recta, con el pie plano y la punta al frente.
const adductor: ExAnim = {
  base: at({ ...palms(-0.16, 0.26), lf: [-0.56, 0.07, 0], rf: [0.56, 0.07, 0], lk: [-0.7, 0, 1], rk: [0.5, 0, 1], feet: [18, 8], drop: 0.095 }), camera: { yaw: -14, pitch: 7 }, work: { 'adductors-r': 2, 'glutes-l': 1, 'quads-l': 1 },
  ...stretch('adductor', { drop: 0.33, root: [-0.27, 0, -0.1], lean: [24, 0], nod: [-14, 0] }, { drop: 0.375, root: [-0.285, 0, -0.12], lean: [28, 0], nod: [-16, 0] }),
};

// ── Tobillo y pie ──
const ankleCircles: ExAnim = {
  base: torso({ legs: 'angle-r', rf: [62, 0, 52], lh: [-0.21, -0.5, 0.08], rh: [0.21, -0.5, 0.08], le: [-1, 0.2, -0.3], re: [1, 0.2, -0.3], rt: [0.75, -0.35, 1] }), camera: { yaw: -56, pitch: 8 }, view: [-0.95, -0.92, 1.2, 0.98], work: { 'calves-r': 2, 'tibialis-r': 2 },
  ...circles('ankle-circles', (a) => ({ rt: [0.75 * Math.cos(a), -0.35 + 0.75 * Math.sin(a), 1] }), 1.7),
};
const kneeToWall: ExAnim = {
  base: at({ ...onWall(0.65, 1.28), drop: 0.07, lean: [6, 0], root: [0, 0, 0.02], lf: [-0.1, 0.07, 0.3], rf: onToes(0.1, 0.02, -0.3, -30), toes: [0, -30] }), camera: { yaw: 84, pitch: 6 }, scene: [wall('z', 0.65)], work: { 'calves-l': 2, 'tibialis-l': 1 },
  moves: [rep('knee-to-wall', { drop: 0.17, root: [0, 0, 0.21], rf: onToes(0.1, 0.02, -0.3, -46), toes: [0, -46] }, 1, 0.8)],
};
const toeWalk: ExAnim = { ...walk(torso({ drop: -0.08, toes: [-46, -46], ...arms([0.21, -0.5, 0.08], [1, 0.2, -0.3]) }), { step: 0.11, lift: 0.07, dur: 0.32, y: 0.15 }), camera: { yaw: -112, pitch: 7 }, work: { calves: 2 } };
const heelWalk: ExAnim = { ...walk(torso({ drop: 0, toes: [34, 34], ...arms([0.21, -0.5, 0.08], [1, 0.2, -0.3]) }), { step: 0.11, lift: 0.06, dur: 0.34, y: 0.075 }), camera: { yaw: -58, pitch: 7 }, work: { tibialis: 2 } };
/** De rodillas con los empeines en el suelo, sentándose hacia los talones. */
const kneelSit = (deg: number, lean: number): Pose => onThighs({ ...KNEELING, ...kneelFall(deg), hands: 'world', lean: [lean, 0], lk: [0, -0.4, 1], rk: [0, -0.4, 1] }, 0.5);
const instep: ExAnim = {
  base: kneelSit(-12, 4), camera: { yaw: -76, pitch: 9 }, scene: [mat(-0.74, 0.34)], work: { tibialis: 2, quads: 1 },
  ...stretch('instep', kneelSit(-64, 2), kneelSit(-70, -3), 2.2, kneelSit(-38, 6)),
};

// ── Muñeca y antebrazo: de cerca ──
const WRIST_VIEW: View = [-0.48, -1.62, 0.96, 0.72];
// Dedos entrelazados: las dos manos son un solo bloque que da la vuelta.
const knot = (a: number): Partial<Pose> => {
  const x = 0.055 * Math.cos(a), y = -0.19 + 0.05 * Math.sin(a), t = 24 * D * Math.cos(a), c = Math.cos(t), s = Math.sin(t);
  return { lh: [x - 0.054 * c, y - 0.054 * s, 0.32], rh: [x + 0.054 * c, y + 0.054 * s, 0.32], lw: [c, s, 0.25], rw: [-c, -s, 0.25], lthumb: [-s, c, 0], rthumb: [-s, c, 0] };
};
const wristCircles: ExAnim = {
  base: torso({ ...arms([0.075, -0.2, 0.32], [1, -0.7, 0]), ...knot(0) }), camera: { yaw: -16, pitch: 12 }, view: WRIST_VIEW, hands: 'fist', work: { forearm: 2 },
  ...circles('wrist-circles', knot, 1.6),
};
// Las palmas y las rodillas no se mueven: el cuerpo pasa por encima de las manos.
const wristRocks: ExAnim = {
  base: ALL_FOURS, camera: FLOOR, scene: [FOURS_MAT], rest: 0, peak: 0, work: { 'wrist-flexors': 2, 'wrist-extensors': 1 },
  moves: [{ id: 'wrist-rocks', dur: 1.2, times: [0.9, 1.5], back: 0.8, hold: 0, keys: [fours(17), fours(-15)] }],
};
/** Hacia dónde apuntan los dedos, a cuatro patas: 0 al frente, 180 hacia las rodillas (girando por fuera). */
const fingers = (deg: number): Partial<Pose> => { const s = Math.sin(deg * D), c = Math.cos(deg * D), thumb = (k: number): V3 => [-k * c, 0, s]; return { lw: [-s, -0.12, c], rw: [s, -0.12, c], lthumb: thumb(-1), rthumb: thumb(1) }; };
const lifted = (p: Partial<Pose>): Partial<Pose> => ({ ...p, lh: [-0.18, 0.085, 0.38], rh: [0.18, 0.085, 0.38] });
const wristFlex: ExAnim = {
  base: { ...ALL_FOURS, ...fingers(172) }, camera: { yaw: -66, pitch: 17 }, scene: [FOURS_MAT], rest: 0.2, work: { 'wrist-flexors': 2, 'wrist-extensors': 1 },
  moves: [
    { id: 'wrist-flex', dur: 1.2, hold: 1, keys: [{ ...fours(-17), ...fingers(172) }] }, { id: 'wrist-flex', dur: 0.9, keys: [{}] },
    { id: 'wrist-flex', dur: 0.35, flow: true, keys: [lifted(fingers(90)), fingers(6)] }, { id: 'wrist-flex', dur: 1.1, hold: 0.8, keys: [{ ...fours(15), ...fingers(6) }, fingers(6)] },
    { id: 'wrist-flex', dur: 0.35, flow: true, keys: [lifted(fingers(90)), {}] },
  ],
};
// Brazo al frente y la mano caída; la otra mano la acerca. Cambia hacia dónde van
// el pulgar y el codo: palma abajo o palma arriba.
const forearm = (rthumb: V3, re: V3, work: ExAnim['work'], camera: Camera, view: View): ExAnim => ({
  base: torso({ rh: [0.02, -0.07, 0.54], re, rw: [0, -0.75, 0.75], rthumb, lh: [-0.02, -0.2, 0.55], le: [-1, -0.8, 0], lw: [0.8, 0, 0.1] }), camera, view, work,
  ...stretch('forearm', { rw: [0, -1, -0.12], lh: [-0.02, -0.21, 0.5] }, { rw: [0, -1, -0.36], lh: [-0.02, -0.21, 0.47] }, 1.3),
});
const extensors = forearm([-1, 0.1, 0], [1, -0.6, 0], { 'wrist-extensors-r': 2 }, { yaw: -46, pitch: 16 }, [-0.88, -1.66, 1.06, 0.86]);
const flexors = forearm([1, 0.1, 0], [0.25, -1, 0], { 'wrist-flexors-r': 2 }, { yaw: -34, pitch: 34 }, [-0.74, -1.5, 1.06, 0.94]);

const ALL: Record<string, ExAnim> = {
  'neck-rotations': neckRotations, 'chin-tuck': chinTuck, 'neck-side-bend-active': neckBend, 'neck-side-stretch': neckStretch, 'upper-trap-stretch': trapStretch,
  'arm-circles': armCircles, 'pass-throughs': passThroughs, 'wall-slides': wallSlides, 'wall-ext-rotation': wallRotation,
  'cross-body-shoulder': crossBody, 'overhead-triceps-stretch': tricepsStretch, 'doorway-chest-stretch': doorway,
  'cat-cow': catCow, 'thoracic-cat-cow': thoracicCat, 'open-book': openBook, 'thoracic-extension': foamRoller, 'childs-pose': childsPose, 'seated-spinal-twist': spinalTwist, 'lat-hang-stretch': latHang,
  'standing-hip-circles': hipCircles, 'lunge-rotation': lungeRotation, 'deep-squat-hold': deepSquat, 'leg-swings': legSwings, '90-90-switch': switch90, '90-90-hold': hold90,
  butterfly, pigeon, 'figure-four': figureFour, 'hip-flexor-lunge': hipFlexor,
  'knee-circles': kneeCircles, 'active-hamstring-lower': hamstringLower, 'standing-hamstring': standingHamstring, 'standing-quad': standingQuad, 'wall-calf': wallCalf, 'soleus-stretch': soleus, 'adductor-stretch': adductor,
  'ankle-circles': ankleCircles, 'knee-to-wall': kneeToWall, 'toe-walk': toeWalk, 'heel-walk': heelWalk, 'instep-stretch': instep,
  'wrist-circles': wristCircles, 'wrist-rocks': wristRocks, 'wrist-flex-ext': wristFlex, 'forearm-extensors': extensors, 'forearm-flexors': flexors,
};
/** Con la mano abierta, salvo las que agarran un palo o una barra. */
export const MOBILITY_ANIMS: Record<string, ExAnim> = Object.fromEntries(Object.entries(ALL).map(([id, a]) => [id, { hands: 'open', ...a }]));

/** El dibujo de un movimiento de movilidad o estiramiento, si lo tiene. */
export const mobilityAnim = (id: string): ExAnim | null => MOBILITY_ANIMS[id] ?? null;
