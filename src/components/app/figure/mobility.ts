// Movilidad y estiramientos para el muñeco: los 46 de la biblioteca.
import { ALL_FOURS, arms, at, feet, flip, FRONT, HANG_STILL, kneelFall, KNEELING, ON_BACK, onToes, rep, SEATED, SIDE, still, THREE, torso, walk, type ExAnim } from './kit';
import { solve, type Camera, type Pose, type V3 } from './rig';
import { post, SEAT } from './machines';
import { beam, wall, type Thing } from './things';

const armCircles: ExAnim = {
  base: at({ lh: [-0.74, 1.42, 0.06], rh: [0.74, 1.42, 0.06], le: [0, -1, 0], re: [0, -1, 0] }), camera: THREE, rest: 0,
  moves: [{ id: 'arm-circles', dur: 0.22, loop: true, keys: [
    { lh: [-0.74, 1.5, 0.12], rh: [0.74, 1.5, 0.12] }, { lh: [-0.74, 1.42, 0.2], rh: [0.74, 1.42, 0.2] },
    { lh: [-0.74, 1.34, 0.12], rh: [0.74, 1.34, 0.12] }, { lh: [-0.74, 1.42, 0.04], rh: [0.74, 1.42, 0.04] },
  ] }],
};
const passThroughs: ExAnim = {
  base: at({ lh: [-0.5, 0.9, 0.3], rh: [0.5, 0.9, 0.3], le: [0, -1, 0], re: [0, -1, 0] }), camera: { yaw: -52, pitch: 6 },
  scene: [{ t: 'bar' }], rest: 0.3,
  moves: [{ id: 'pass-throughs', dur: 0.7, keys: [{ lh: [-0.52, 1.98, 0.02], rh: [0.52, 1.98, 0.02] }, { lh: [-0.5, 1.0, -0.32], rh: [0.5, 1.0, -0.32] }, { lh: [-0.52, 1.98, 0.02], rh: [0.52, 1.98, 0.02] }, { lh: [-0.5, 0.9, 0.3], rh: [0.5, 0.9, 0.3] }] }],
};
const wallSlides: ExAnim = {
  base: at({ lh: [-0.4, 1.55, -0.06], rh: [0.4, 1.55, -0.06], le: [-1, -1, 0], re: [1, -1, 0] }), camera: FRONT,
  moves: [{ id: 'wall-slides', dur: 1, hold: 0.2, keys: [{ lh: [-0.28, 2.0, -0.06], rh: [0.28, 2.0, -0.06], le: [-1, -0.4, 0], re: [1, -0.4, 0] }, { lh: [-0.4, 1.55, -0.06], rh: [0.4, 1.55, -0.06], le: [-1, -1, 0], re: [1, -1, 0] }] }],
};
const hipCircles: ExAnim = {
  base: at({ hands: 'neck', lh: [-0.2, -0.55, 0.02], rh: [0.2, -0.55, 0.02], le: [-1, 0, 0], re: [1, 0, 0], lf: [-0.2, 0.07, 0], rf: [0.2, 0.07, 0], feet: [12, 12] }),
  camera: THREE, rest: 0,
  moves: [{ id: 'hip-circles', dur: 0.45, loop: true, keys: [
    { root: [0.08, 0, 0], lean: [0, -6] }, { root: [0, 0, 0.08], lean: [-6, 0] }, { root: [-0.08, 0, 0], lean: [0, 6] }, { root: [0, 0, -0.08], lean: [6, 0] },
  ] }],
};
const lungeRotation: ExAnim = {
  base: at({ drop: 0.38, lean: [30, 0], lf: [-0.12, 0.07, 0.5], rf: [0.12, 0.07, -0.5], rk: [0, -0.4, 1], rt: [0, -0.3, -1], lh: [-0.3, 0.07, 0.5], rh: [0.14, 0.07, 0.42], le: [-1, 0, 0], re: [0, 0, -1] }),
  camera: THREE,
  moves: [{ id: 'lunge-rotation', dur: 1, hold: 0.5, keys: [{ yaw: 70, lean: [26, -6], lh: [-0.3, 0.07, 0.5], rh: [0.5, 1.5, 0.1], re: [1, 0, 0] }, { yaw: 0, lean: [30, 0], rh: [0.14, 0.07, 0.42], re: [0, 0, -1] }] }],
};
const deepSquat: ExAnim = {
  base: at({ drop: 0.5, root: [0, 0, -0.1], lean: [24, 0], hands: 'neck', lh: [-0.02, -0.25, 0.24], rh: [0.02, -0.25, 0.24], le: [-1, -0.2, 0.3], re: [1, -0.2, 0.3], lf: [-0.2, 0.07, 0], rf: [0.2, 0.07, 0], lk: [-0.5, 0, 1], rk: [0.5, 0, 1], feet: [22, 22] }),
  camera: THREE, rest: 0,
  moves: still('deep-squat', { drop: 0.53, lean: [26, 0] }, { drop: 0.5, lean: [24, 0] }),
};
const legSwings: ExAnim = {
  base: at({ lh: [-0.2, 0.86, 0.04], rh: [0.4, 1.3, 0.05], re: [1, 0, 0] }), camera: SIDE, rest: 0,
  scene: post(0.55, 0.1, 1.9),
  moves: [{ id: 'leg-swings', dur: 0.5, keys: [{ rf: [0.12, 0.42, 0.62], rk: [0, 0.2, 1] }, { rf: [0.12, 0.3, -0.5], rk: [0, -0.2, 1] }] }],
};
const hamstringLower: ExAnim = {
  base: at({ drop: 0.83, lean: [-90, 0], root: [0, 0, 0.1], lh: [-0.25, 0.07, -0.05], rh: [0.25, 0.07, -0.05], le: [-1, 0, 0], re: [1, 0, 0], lt: [0, 1, 0.3], legs: 'angle-r', lf: [-0.1, 0.07, 1.0], rf: [174, 0, 6], lk: [0, 1, 0] }),
  camera: SIDE,
  moves: [{ id: 'hamstring-lower', dur: 1.1, hold: 0.2, keys: [{ rf: [94, 0, 3] }, { rf: [174, 0, 6] }] }],
};
const crossBody: ExAnim = {
  base: at({ lh: [0.36, 1.36, 0.16], le: [0, -0.3, 1], rh: [0.08, 1.22, 0.24], re: [1, -1, 0] }), camera: FRONT, rest: 0,
  moves: still('cross-body', { lh: [0.42, 1.36, 0.12] }, { lh: [0.36, 1.36, 0.16] }),
};
const tricepsStretch: ExAnim = {
  base: at({ hands: 'neck', lh: [0.04, 0.02, -0.12], le: [-0.2, 1, 0], rh: [-0.12, 0.3, -0.02], re: [1, 0.4, 0] }), camera: FRONT, rest: 0,
  moves: still('triceps-stretch', { lh: [0.08, -0.02, -0.12] }, { lh: [0.04, 0.02, -0.12] }),
};
const childsPose: ExAnim = {
  base: at({ drop: 0.68, root: [0, 0, -0.56], lean: [84, 0], lh: [-0.18, 0.05, 0.42], rh: [0.18, 0.05, 0.42], le: [-0.4, 0.3, 0], re: [0.4, 0.3, 0], lf: [-0.1, 0.07, -0.6], rf: [0.1, 0.07, -0.6], lk: [0, 0, 1], rk: [0, 0, 1], lt: [0, -0.3, -1], rt: [0, -0.3, -1] }),
  camera: SIDE, rest: 0,
  moves: still('childs-pose', { lean: [89, 0], drop: 0.69 }, { lean: [84, 0], drop: 0.68 }),
};
const butterfly: ExAnim = {
  base: at({ drop: 0.82, lean: [12, 0], hands: 'world', lh: [-0.05, 0.1, 0.34], rh: [0.05, 0.1, 0.34], le: [-1, 0, 0], re: [1, 0, 0], lf: [-0.04, 0.07, 0.34], rf: [0.04, 0.07, 0.34], lk: [-1, 0.25, 0.2], rk: [1, 0.25, 0.2], feet: [70, 70] }),
  camera: { yaw: -25, pitch: 16 }, rest: 0,
  moves: still('butterfly', { lean: [22, 0], lk: [-1, 0.05, 0.2], rk: [1, 0.05, 0.2] }, { lean: [12, 0], lk: [-1, 0.25, 0.2], rk: [1, 0.25, 0.2] }),
};
const hipFlexor: ExAnim = {
  // Rodilla de atrás en el suelo. Primero mete la pelvis, luego avanza, y ahí se
  // queda respirando: en cada respiración cede un poco más. Vuelve despacio.
  base: at({ drop: 0.43, lean: [3, 0], arch: [-0.014, 0], lf: [-0.12, 0.07, 0.45], rf: [0.12, 0.068, -0.44], lk: [0, 0.4, 1], rk: [0, -1, 0.16], rt: [0, -0.29, -1], hands: 'world', lh: [-0.18, 0.62, 0.36], rh: [-0.03, 0.63, 0.35], le: [-1, -0.3, -0.35], re: [1, -0.3, -0.45] }),
  camera: { yaw: -72, pitch: 9 }, rest: 0.5, hands: 'open', peak: 1, work: { 'hip-flexors-r': 2, 'quads-r': 2, 'glutes-r': 1 },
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
const standingHamstring: ExAnim = {
  base: at({ lf: [-0.12, 0.07, 0.48], lk: [0, 1, 1], rf: [0.12, 0.07, -0.06], rk: [0, 0, 1], drop: 0.08, lean: [30, 0], hands: 'world', lh: [-0.16, 0.62, 0.3], rh: [0.16, 0.62, 0.3], le: [-1, 0, 0], re: [1, 0, 0] }),
  camera: SIDE, rest: 0,
  moves: still('standing-hamstring', { lean: [42, 0], root: [0, 0, -0.06], lh: [-0.16, 0.5, 0.36], rh: [0.16, 0.5, 0.36] }, { lean: [30, 0], root: [0, 0, 0], lh: [-0.16, 0.62, 0.3], rh: [0.16, 0.62, 0.3] }),
};
const standingQuad: ExAnim = {
  base: at({ rf: [0.12, 0.72, -0.24], rk: [0, -1, 0.2], rh: [0.16, 0.74, -0.27], re: [0, -0.3, -1], lh: [-0.5, 1.2, 0.2], le: [-1, -0.2, 0] }), camera: SIDE, rest: 0,
  moves: still('standing-quad', { rf: [0.12, 0.8, -0.2], rh: [0.16, 0.82, -0.23] }, { rf: [0.12, 0.72, -0.24], rh: [0.16, 0.74, -0.27] }),
};
const wallCalf: ExAnim = {
  base: at({ lean: [18, 0], lf: [-0.12, 0.07, 0.28], rf: [0.12, 0.07, -0.55], rk: [0, 0, 1], lh: [-0.2, 1.42, 0.62], rh: [0.2, 1.42, 0.62], le: [-1, -1, 0], re: [1, -1, 0] }),
  camera: SIDE, rest: 0, scene: [wall('z', 0.7)],
  moves: still('wall-calf', { root: [0, 0, 0.05], drop: 0.06 }, { root: [0, 0, 0], drop: -0.02 }),
};
const adductor: ExAnim = {
  base: at({ lf: [-0.55, 0.07, 0], rf: [0.55, 0.07, 0], lk: [-1, 0, 0.6], rk: [1, 0, 0.2], feet: [30, 30], drop: 0.2, hands: 'neck', lh: [-0.3, -0.62, 0.15], rh: [0.3, -0.62, 0.15], le: [-1, 0, 0], re: [1, 0, 0] }),
  camera: FRONT, rest: 0.2,
  moves: [{ id: 'adductor', dur: 1, hold: 0.5, keys: [{ drop: 0.38, root: [-0.3, 0, 0], lean: [14, 0] }, { drop: 0.2, root: [0, 0, 0], lean: [0, 0] }] }],
};

// ── Cuello: de cerca ──
const CLOSE: [number, number, number, number] = [-0.62, -1.95, 1.24, 1.02];
const SITTING: [number, number, number, number] = [-0.62, -1.56, 1.24, 1.12];
const neckRotations: ExAnim = {
  base: torso({}), camera: FRONT, view: CLOSE, rest: 0.2,
  moves: [{ id: 'neck', dur: 1, hold: 0.25, keys: [{ look: 62 }] }, { id: 'neck', dur: 0.9, keys: [{}] }, { id: 'neck', dur: 1, hold: 0.25, keys: [{ look: -62 }] }],
};
const chinTuck: ExAnim = { base: torso({ chin: -0.015 }), camera: { yaw: -80, pitch: 4 }, view: [-0.62, -1.95, 1.24, 0.9], rest: 0.4, moves: [rep('neck', { chin: 0.055, nod: [5, 0] }, 0.8, 1.2)] };
/** Sentado, con las manos en los muslos. */
const SIT = { ...SEATED, lean: [0, 0] as [number, number], ...arms([0.15, -0.43, 0.32], [1, -0.6, 0]) };
const neckBend: ExAnim = {
  base: SIT, camera: FRONT, view: SITTING, scene: SEAT, rest: 0.2,
  moves: [{ id: 'neck', dur: 0.9, hold: 0.6, keys: [{ nod: [0, 30] }] }, { id: 'neck', dur: 0.8, keys: [{}] }, { id: 'neck', dur: 0.9, hold: 0.6, keys: [{ nod: [0, -30] }] }],
};
// Una mano agarra el asiento para que el hombro no suba; la otra solo pesa.
const GRAB: Partial<Pose> = { lh: [-0.25, -0.59, -0.02], le: [-0.3, 0, -1], lw: [0.2, -1, 0] };
const neckStretch: ExAnim = {
  base: { ...SIT, ...GRAB, nod: [0, 24], rh: [0.03, 0.3, 0.03], re: [1, 0.2, 0], rw: [-1, -0.35, 0] }, camera: FRONT, view: SITTING, scene: SEAT, rest: 0,
  moves: still('neck', { nod: [0, 33], rh: [0.07, 0.29, 0.03] }, { nod: [0, 24], rh: [0.03, 0.3, 0.03] }),
};
const trapStretch: ExAnim = {
  base: { ...SIT, ...GRAB, nod: [22, 12], look: 42 }, camera: { yaw: -24, pitch: 6 }, view: SITTING, scene: SEAT, rest: 0,
  moves: still('neck', { nod: [36, 18] }, { nod: [22, 12] }),
};

// ── Hombro ──
// Codo clavado al costado; el dorso de la mano llega a la pared.
const wallRotation: ExAnim = {
  base: torso({ rh: [0.05, -0.34, 0.24], re: [0, -1, 0], lh: [-0.21, -0.5, 0.08], le: [-1, 0.2, -0.3] }), camera: { yaw: 24, pitch: 12 }, scene: [wall('x', 0.44, { from: -0.45, to: 0.75 })],
  moves: [rep('wall-rotation', { rh: [0.34, -0.34, 0.25], re: [0, -1, 0] }, 0.9, 0.9)],
};
const DOOR: Thing[] = ([[[0.56, 0, 0.05], [0.56, 2.14, 0.05]], [[-0.62, 0, 0.05], [-0.62, 2.14, 0.05]], [[-0.66, 2.1, 0.05], [0.6, 2.1, 0.05]]] as const).map(([a, b]) => beam([...a], [...b], 0.09, 0.11, { wood: true }));
const doorway: ExAnim = {
  base: torso({ hands: 'world', rh: [0.47, 1.68, 0.06], re: [1, -1, 0], rw: [0, 1, 0.1], lh: [-0.24, 0.87, 0.06], le: [0, 0, -1], rf: [0.12, 0.07, 0.26], lf: [-0.12, 0.07, -0.18], root: [0, 0, 0.02] }), camera: { yaw: -34, pitch: 7 },
  scene: DOOR, rest: 0,
  moves: still('doorway', { yaw: -30, hip: -14, root: [0, 0, 0.15], lh: [-0.26, 0.87, 0.0] }, { yaw: 0, hip: 0, root: [0, 0, 0.02] }, 1.8),
};

// ── Espalda ──
const FLOOR: Camera = { yaw: -82, pitch: 9 };
const catCow: ExAnim = {
  base: ALL_FOURS, camera: FLOOR, rest: 0,
  moves: [{ id: 'cat-cow', dur: 1.2, hold: 0.1, keys: [{ arch: [0.1, 0.11], nod: [42, 0] }, { arch: [-0.075, -0.05], nod: [-44, 0] }] }],
};
const thoracicCat: ExAnim = {
  base: ALL_FOURS, camera: FLOOR, rest: 0,
  moves: [{ id: 'cat-cow', dur: 1, hold: 0.1, keys: [{ arch: [0, 0.12], nod: [20, 0] }, { arch: [0, -0.045], nod: [-22, 0] }] }],
};
// De lado: las rodillas no se mueven, el brazo de arriba abre como un libro.
const openBook: ExAnim = {
  base: at({ axis: 'body', drop: 0.72, lean: [0, 90], lf: [-0.42, 0.28, 0.4], rf: [-0.42, 0.08, 0.4], lk: [0.4, 0, 1], rk: [0.4, 0, 1], lt: [-0.3, 0, 1], rt: [-0.3, 0, 1], rh: [0.45, 0.06, 0.56], lh: [0.45, 0.17, 0.56], le: [0.3, 1, 0], re: [1, 0.25, 0] }), camera: { yaw: 12, pitch: 52 }, peak: 1,
  moves: [
    { id: 'open-book', dur: 0.8, flow: true, hold: 0.7, keys: [{ yaw: -34, look: -24, lh: [0.46, 0.92, 0.06], le: [0.5, 0, -1] }, { yaw: -78, look: -56, lh: [0.5, 0.16, -0.62], le: [0.6, -0.6, 0] }] },
    { id: 'open-book', dur: 0.8, flow: true, keys: [{ yaw: -34, look: -24, lh: [0.46, 0.92, 0.06], le: [0.5, 0, -1] }, {}] },
  ],
};
const foamRoller: ExAnim = {
  base: torso({ ...ON_BACK, hands: 'torso', lean: [-72, 0], nod: [10, 0], ...arms([0.12, 0.17, -0.05], [1, 0.4, 0.3]) }), camera: FLOOR, scene: [{ t: 'disc', at: [0, 0.085, -0.3], r: 0.085 }],
  moves: [rep('foam-roller', { lean: [-86, 0], arch: [0, -0.07], nod: [-22, 0] }, 1.2, 0.5)],
};
const spinalTwist: ExAnim = {
  base: at({ drop: 0.83, lean: [-4, 0], yaw: 14, look: 10, lf: [-0.1, 0.08, 0.88], lk: [0, 1, 0], lt: [0, 1, 0.25], rf: [-0.24, 0.07, 0.4], rk: [0, 1, 0], lh: [0.13, 0.44, 0.44], le: [0.4, 0.1, 1], rh: [0.24, 0.06, -0.3], re: [0.4, 0, -1], rw: [0.3, -0.2, -1] }), camera: { yaw: -46, pitch: 12 }, rest: 0,
  moves: still('spinal-twist', { yaw: 48, look: 44, rh: [0.12, 0.06, -0.38] }, { yaw: 14, look: 10, rh: [0.24, 0.06, -0.3] }, 1.8),
};

// ── Cadera ──
/** 90/90: una pierna doblada delante y la otra a un lado, las dos en el suelo. */
const NINETY: Partial<Pose> = { drop: 0.81, lf: [0.12, 0.08, 0.5], lk: [-1, 0.05, 0.25], lt: [1, 0, 0.3], rf: [0.52, 0.08, -0.34], rk: [1, 0, 0.8], rt: [0.2, 0, -1] };
const SIT_BACK: Partial<Pose> = { lean: [-12, 0], lh: [-0.3, 0.05, -0.34], rh: [0.3, 0.05, -0.34], le: [-0.4, 0, -1], re: [0.4, 0, -1], lw: [-0.3, -0.1, -1], rw: [0.3, -0.1, -1] };
const KNEES_UP: Partial<Pose> = { drop: 0.81, ...feet([0.3, 0.07, 0.42], [0.35, 1, 0]), lt: [-0.3, -0.35, 1], rt: [0.3, -0.35, 1] };
const switch90: ExAnim = {
  base: at({ ...NINETY, ...SIT_BACK }), camera: { yaw: -16, pitch: 24 }, rest: 0.3,
  moves: [{ id: 'switch-90', dur: 0.8, keys: [KNEES_UP], flow: false }, { id: 'switch-90', dur: 0.8, hold: 0.4, keys: [flip(at({ ...NINETY, ...SIT_BACK }))] }, { id: 'switch-90', dur: 0.8, keys: [KNEES_UP] }],
};
const hold90: ExAnim = {
  base: at({ ...NINETY, lean: [10, 0], lh: [-0.26, 0.06, 0.4], rh: [0.26, 0.06, 0.4], le: [-1, 0.2, -0.3], re: [1, 0.2, -0.3], lw: [0, -0.1, 1], rw: [0, -0.1, 1] }), camera: { yaw: -44, pitch: 20 }, rest: 0,
  moves: still('hold-90', { lean: [48, 0], nod: [-6, 0], lh: [-0.26, 0.06, 0.62], rh: [0.26, 0.06, 0.62] }, { lean: [10, 0], lh: [-0.26, 0.06, 0.4], rh: [0.26, 0.06, 0.4] }, 2),
};
const pigeon: ExAnim = {
  base: at({ drop: 0.77, lean: [10, 0], lf: [0.2, 0.08, 0.32], lk: [-1, 0.05, 0.6], lt: [1, 0, 0.3], rf: [0.13, 0.08, -0.87], rk: [0, -1, 0.1], rt: [0, -0.2, -1], lh: [-0.24, 0.06, 0.42], rh: [0.24, 0.06, 0.42], le: [-0.6, 0.2, -1], re: [0.6, 0.2, -1], lw: [0, -0.1, 1], rw: [0, -0.1, 1] }), camera: { yaw: -62, pitch: 14 }, rest: 0,
  moves: still('pigeon', { lean: [54, 0], nod: [-6, 0], lh: [-0.24, 0.06, 0.74], rh: [0.24, 0.06, 0.74] }, { lean: [10, 0], lh: [-0.24, 0.06, 0.42], rh: [0.24, 0.06, 0.42] }, 2),
};
// Un tobillo sobre la otra rodilla; las manos tiran del muslo de abajo.
const four = (thigh: number): Pose => {
  const p = at({ drop: 0.83, lean: [-92, 0], legs: 'angle-r', rf: [thigh, 4, 92], lk: [-1, 0.5, 0.2], lt: [0.6, 0.6, 0.2] });
  const { rk, rhip } = solve(p), m = (k: number, x: number): V3 => [rhip[0] + (rk[0] - rhip[0]) * k + x, rhip[1] + (rk[1] - rhip[1]) * k - 0.03, rhip[2] + (rk[2] - rhip[2]) * k - 0.02];
  return { ...p, lf: [rk[0] + 0.07, rk[1] - 0.02, rk[2] - 0.12], lh: m(0.62, -0.08), rh: m(0.62, 0.1), le: [-1, 0, 0], re: [1, 0, 0] };
};
const figureFour: ExAnim = { base: four(142), camera: { yaw: -52, pitch: 16 }, rest: 0, moves: still('figure-four', four(163), four(142), 1.8) };

// ── Rodilla, tobillo y pie ──
/** Las manos en las rodillas, estén donde estén. */
const onKnees = (p: Pose): Pose => { const { lk, rk } = solve(p); return { ...p, lh: [lk[0] - 0.02, lk[1] + 0.07, lk[2] + 0.02], rh: [rk[0] + 0.02, rk[1] + 0.07, rk[2] + 0.02], le: [-1, 0, 0.2], re: [1, 0, 0.2] }; };
const kneeRound = (x: number, z: number) => onKnees(at({ ...feet([0.06, 0.07, 0]), drop: 0.17, lean: [46, 0], nod: [-20, 0], root: [x, 0, -0.14 + z], lk: [x * 6, 0, 1], rk: [x * 6, 0, 1] }));
const kneeCircles: ExAnim = { base: kneeRound(0, 0), camera: { yaw: -38, pitch: 10 }, rest: 0, moves: [{ id: 'knee-circles', dur: 0.4, loop: true, keys: [kneeRound(0.06, 0), kneeRound(0, 0.05), kneeRound(-0.06, 0), kneeRound(0, -0.05)] }] };
const point = (deg: number): Partial<Pose> => { const a = (deg * Math.PI) / 180; return { rt: [0.75 * Math.cos(a), -0.35 + 0.75 * Math.sin(a), 1] }; };
const ankleCircles: ExAnim = {
  base: torso({ legs: 'angle-r', rf: [62, 0, 52], lh: [-0.21, -0.5, 0.08], rh: [0.21, -0.5, 0.08], le: [-1, 0.2, -0.3], re: [1, 0.2, -0.3], ...point(0) }), camera: { yaw: -56, pitch: 8 }, view: [-0.95, -0.92, 1.2, 0.98], rest: 0,
  moves: [{ id: 'ankle-circles', dur: 0.3, loop: true, keys: [0, 60, 120, 180, 240, 300].map(point) }],
};
const kneeToWall: ExAnim = {
  base: at({ drop: 0.07, lean: [6, 0], root: [0, 0, 0.02], lf: [-0.1, 0.07, 0.3], rf: onToes(0.1, 0.02, -0.3, -30), toes: [0, -30], lh: [-0.2, 1.28, 0.6], rh: [0.2, 1.28, 0.6], le: [-0.8, -1, 0], re: [0.8, -1, 0], lw: [0, 1, 0.1], rw: [0, 1, 0.1] }), camera: { yaw: 84, pitch: 6 }, scene: [wall('z', 0.65)],
  moves: [rep('knee-to-wall', { drop: 0.17, root: [0, 0, 0.21], rf: onToes(0.1, 0.02, -0.3, -46), toes: [0, -46] }, 0.9, 0.5)],
};
const toeWalk: ExAnim = { ...walk(torso({ drop: -0.08, toes: [-46, -46], ...arms([0.21, -0.5, 0.08], [1, 0.2, -0.3]) }), { step: 0.11, lift: 0.07, dur: 0.32, y: 0.15 }), camera: { yaw: -70, pitch: 7 } };
const heelWalk: ExAnim = { ...walk(torso({ drop: 0, toes: [34, 34], ...arms([0.21, -0.5, 0.08], [1, 0.2, -0.3]) }), { step: 0.11, lift: 0.06, dur: 0.34, y: 0.075 }), camera: { yaw: -70, pitch: 7 } };
const soleus: ExAnim = {
  base: at({ lean: [12, 0], lf: [-0.12, 0.07, 0.24], rf: [0.12, 0.07, -0.26], toes: [0, 0], drop: 0.08, lh: [-0.2, 1.36, 0.62], rh: [0.2, 1.36, 0.62], le: [-0.8, -1, 0], re: [0.8, -1, 0], lw: [0, 1, 0.1], rw: [0, 1, 0.1] }), camera: SIDE, rest: 0, scene: [wall('z', 0.68)],
  moves: still('soleus', { drop: 0.19, root: [0, 0, 0.03] }, { drop: 0.08, root: [0, 0, 0] }),
};
const instep: ExAnim = {
  base: { ...KNEELING, ...kneelFall(-20), lean: [4, 0], lk: [0, -0.4, 1], rk: [0, -0.4, 1], ...arms([0.15, -0.46, 0.26], [1, -0.4, -0.2]) }, camera: SIDE, rest: 0.2,
  moves: [rep('instep', { ...kneelFall(-55), lean: [-2, 0] }, 1.2, 1)],
};

// ── Muñeca y antebrazo: de cerca ──
const WRIST_VIEW: [number, number, number, number] = [-0.48, -1.62, 0.96, 0.72];
// Dedos entrelazados: las dos manos giran a la vez.
const knot = (deg: number): Partial<Pose> => {
  const a = (deg * Math.PI) / 180, x = 0.045 * Math.cos(a), y = 0.05 * Math.sin(a);
  return { lh: [-0.075 + x, -0.2 + y, 0.32], rh: [0.075 + x, -0.2 - y, 0.32], lw: [1, 0.1 - y * 14, 0.35 + x * 6], rw: [-1, 0.1 + y * 14, 0.35 - x * 6] };
};
const wristCircles: ExAnim = {
  base: torso({ ...arms([0.075, -0.2, 0.32], [1, -0.7, 0]), ...knot(0) }), camera: { yaw: -16, pitch: 12 }, view: WRIST_VIEW, rest: 0,
  moves: [{ id: 'wrist-circles', dur: 0.28, loop: true, keys: [0, 60, 120, 180, 240, 300].map(knot) }],
};
const wristRocks: ExAnim = {
  base: { ...ALL_FOURS, root: [0, 0, -0.16] }, camera: FLOOR, rest: 0,
  moves: still('wrist-rocks', { root: [0, 0, 0.03], ...feet([0.11, 0.07, -0.44], [0, -1, 0.5]) }, { root: [0, 0, -0.18] }, 1.2),
};
const BACKWARDS: Partial<Pose> = { lw: [0, -0.12, -1], rw: [0, -0.12, -1] };
const wristFlex: ExAnim = {
  base: { ...ALL_FOURS, ...BACKWARDS }, camera: FLOOR, rest: 0.3,
  moves: [rep('wrist-flex', { root: [0, 0, -0.24], drop: 0.47, lean: [82, 0] }, 1.2, 0.6)],
};
// Brazo al frente y la mano caída; la otra mano la acerca. Cambia dónde está el
// pulgar: palma abajo o palma arriba.
const forearm = (thumb: V3): ExAnim => ({
  base: torso({ rh: [0.02, -0.07, 0.54], re: [1, -0.6, 0], rw: [0, -0.9, 0.55], thumb, lh: [-0.02, -0.2, 0.55], le: [-1, -0.8, 0], lw: [0.8, 0, 0.1] }), camera: { yaw: -46, pitch: 10 }, view: [-0.84, -1.72, 1.02, 0.78], rest: 0,
  moves: still('forearm', { rw: [0, -1, -0.32], lh: [-0.02, -0.21, 0.48] }, { rw: [0, -0.9, 0.55], lh: [-0.02, -0.2, 0.55] }, 1.6),
});
const extensors = forearm([-1, 0.1, 0]);
const flexors = forearm([1, 0.1, 0]);

export const MOBILITY_ANIMS: Record<string, ExAnim> = {
  'neck-rotations': neckRotations, 'chin-tuck': chinTuck, 'neck-side-bend-active': neckBend, 'neck-side-stretch': neckStretch, 'upper-trap-stretch': trapStretch,
  'arm-circles': armCircles, 'pass-throughs': passThroughs, 'wall-slides': wallSlides, 'wall-ext-rotation': wallRotation,
  'cross-body-shoulder': crossBody, 'overhead-triceps-stretch': tricepsStretch, 'doorway-chest-stretch': doorway,
  'cat-cow': catCow, 'thoracic-cat-cow': thoracicCat, 'open-book': openBook, 'thoracic-extension': foamRoller, 'childs-pose': childsPose, 'seated-spinal-twist': spinalTwist, 'lat-hang-stretch': HANG_STILL,
  'standing-hip-circles': hipCircles, 'lunge-rotation': lungeRotation, 'deep-squat-hold': deepSquat, 'leg-swings': legSwings, '90-90-switch': switch90, '90-90-hold': hold90,
  butterfly, pigeon, 'figure-four': figureFour, 'hip-flexor-lunge': hipFlexor,
  'knee-circles': kneeCircles, 'active-hamstring-lower': hamstringLower, 'standing-hamstring': standingHamstring, 'standing-quad': standingQuad, 'wall-calf': wallCalf, 'soleus-stretch': soleus, 'adductor-stretch': adductor,
  'ankle-circles': ankleCircles, 'knee-to-wall': kneeToWall, 'toe-walk': toeWalk, 'heel-walk': heelWalk, 'instep-stretch': instep,
  'wrist-circles': wristCircles, 'wrist-rocks': wristRocks, 'wrist-flex-ext': wristFlex, 'forearm-extensors': extensors, 'forearm-flexors': flexors,
};

/** El dibujo de un movimiento de movilidad o estiramiento, si lo tiene. */
export const mobilityAnim = (id: string): ExAnim | null => MOBILITY_ANIMS[id] ?? null;
