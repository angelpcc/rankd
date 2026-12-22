// Movilidad y estiramientos para el muñeco. Solo los que se entienden bien con
// un muñeco sin manos, pies ni cuello articulados: el resto se queda en texto.
import type { Camera, Pose } from './rig';
import { EXERCISE_ANIMS, STAND, type ExAnim } from './exercises';

const SIDE: Camera = { yaw: -90, pitch: 6 };
const FRONT: Camera = { yaw: -14, pitch: 6 };
const THREE: Camera = { yaw: -50, pitch: 10 };
const VIEW_TALL: [number, number, number, number] = [-1.1, -2.5, 2.2, 2.6];
const VIEW_LOW: [number, number, number, number] = [-1.15, -1.5, 2.3, 1.62];
const at = (p: Partial<Pose>): Pose => ({ ...STAND, ...p });
const still = (id: string, a: Partial<Pose>, b: Partial<Pose>, dur = 1.6) => [{ id, dur, keys: [a, b] }];

const armCircles: ExAnim = {
  base: at({ lh: [-0.74, 1.42, 0.06], rh: [0.74, 1.42, 0.06], le: [0, -1, 0], re: [0, -1, 0] }), camera: THREE, rest: 0,
  moves: [{ id: 'arm-circles', dur: 0.22, keys: [
    { lh: [-0.74, 1.5, 0.12], rh: [0.74, 1.5, 0.12] }, { lh: [-0.74, 1.42, 0.2], rh: [0.74, 1.42, 0.2] },
    { lh: [-0.74, 1.34, 0.12], rh: [0.74, 1.34, 0.12] }, { lh: [-0.74, 1.42, 0.04], rh: [0.74, 1.42, 0.04] },
  ] }],
};
const passThroughs: ExAnim = {
  base: at({ lh: [-0.5, 0.9, 0.3], rh: [0.5, 0.9, 0.3], le: [0, -1, 0], re: [0, -1, 0] }), camera: SIDE, view: VIEW_TALL,
  scene: undefined, rest: 0.3,
  moves: [{ id: 'pass-throughs', dur: 0.7, keys: [{ lh: [-0.52, 1.98, 0.02], rh: [0.52, 1.98, 0.02] }, { lh: [-0.5, 1.0, -0.32], rh: [0.5, 1.0, -0.32] }, { lh: [-0.52, 1.98, 0.02], rh: [0.52, 1.98, 0.02] }, { lh: [-0.5, 0.9, 0.3], rh: [0.5, 0.9, 0.3] }] }],
};
const wallSlides: ExAnim = {
  base: at({ lh: [-0.4, 1.55, -0.06], rh: [0.4, 1.55, -0.06], le: [-1, -1, 0], re: [1, -1, 0] }), camera: FRONT, view: VIEW_TALL,
  moves: [{ id: 'wall-slides', dur: 1, hold: 0.2, keys: [{ lh: [-0.28, 2.0, -0.06], rh: [0.28, 2.0, -0.06], le: [-1, -0.4, 0], re: [1, -0.4, 0] }, { lh: [-0.4, 1.55, -0.06], rh: [0.4, 1.55, -0.06], le: [-1, -1, 0], re: [1, -1, 0] }] }],
};
const hipCircles: ExAnim = {
  base: at({ hands: 'neck', lh: [-0.2, -0.55, 0.02], rh: [0.2, -0.55, 0.02], le: [-1, 0, 0], re: [1, 0, 0], lf: [-0.2, 0.07, 0], rf: [0.2, 0.07, 0], feet: [12, 12] }),
  camera: THREE, rest: 0,
  moves: [{ id: 'hip-circles', dur: 0.4, keys: [
    { root: [0.08, 0, 0], lean: [0, -6] }, { root: [0, 0, 0.08], lean: [-6, 0] }, { root: [-0.08, 0, 0], lean: [0, 6] }, { root: [0, 0, -0.08], lean: [6, 0] },
  ] }],
};
const lungeRotation: ExAnim = {
  base: at({ drop: 0.38, lean: [30, 0], lf: [-0.12, 0.07, 0.5], rf: [0.12, 0.07, -0.5], rk: [0, -0.4, 1], lh: [-0.3, 0.07, 0.5], rh: [0.14, 0.07, 0.42], le: [-1, 0, 0], re: [0, 0, -1] }),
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
  scene: { lines: [[[0.55, 0, 0.1], [0.55, 2, 0.1], 0.05]] },
  moves: [{ id: 'leg-swings', dur: 0.5, keys: [{ rf: [0.12, 0.42, 0.62], rk: [0, 0.2, 1] }, { rf: [0.12, 0.3, -0.5], rk: [0, -0.2, 1] }] }],
};
const hamstringLower: ExAnim = {
  base: at({ drop: 0.83, lean: [-90, 0], root: [0, 0, 0.1], lh: [-0.25, 0.07, -0.05], rh: [0.25, 0.07, -0.05], le: [0, -1, 0], re: [0, -1, 0], lf: [-0.1, 0.07, 0.98], rf: [0.1, 0.94, 0.26], lk: [0, 1, 0], rk: [0, 0, 1], feet: [0, 0] }),
  camera: SIDE, view: VIEW_LOW,
  moves: [{ id: 'hamstring-lower', dur: 1.1, hold: 0.2, keys: [{ rf: [0.1, 0.1, 0.98] }, { rf: [0.1, 0.94, 0.26] }] }],
};
const crossBody: ExAnim = {
  base: at({ lh: [0.36, 1.36, 0.16], le: [0, -0.3, 1], rh: [0.08, 1.22, 0.24], re: [1, -1, 0] }), camera: FRONT, rest: 0,
  moves: still('cross-body', { lh: [0.42, 1.36, 0.12] }, { lh: [0.36, 1.36, 0.16] }),
};
const tricepsStretch: ExAnim = {
  base: at({ hands: 'neck', lh: [0.04, 0.02, -0.12], le: [-0.2, 1, 0], rh: [-0.12, 0.3, -0.02], re: [1, 0.4, 0] }), camera: FRONT, view: VIEW_TALL, rest: 0,
  moves: still('triceps-stretch', { lh: [0.08, -0.02, -0.12] }, { lh: [0.04, 0.02, -0.12] }),
};
const childsPose: ExAnim = {
  base: at({ drop: 0.68, root: [0, 0, -0.56], lean: [84, 0], lh: [-0.18, 0.05, 0.42], rh: [0.18, 0.05, 0.42], le: [-0.4, 0.3, 0], re: [0.4, 0.3, 0], lf: [-0.1, 0.07, -0.6], rf: [0.1, 0.07, -0.6], lk: [0, 0, 1], rk: [0, 0, 1], feet: [0, 0] }),
  camera: SIDE, view: VIEW_LOW, rest: 0,
  moves: still('childs-pose', { lean: [89, 0], drop: 0.69 }, { lean: [84, 0], drop: 0.68 }),
};
const butterfly: ExAnim = {
  base: at({ drop: 0.82, lean: [12, 0], hands: 'world', lh: [-0.05, 0.1, 0.34], rh: [0.05, 0.1, 0.34], le: [-1, 0, 0], re: [1, 0, 0], lf: [-0.04, 0.07, 0.34], rf: [0.04, 0.07, 0.34], lk: [-1, 0.25, 0.2], rk: [1, 0.25, 0.2], feet: [70, 70] }),
  camera: { yaw: -25, pitch: 16 }, view: VIEW_LOW, rest: 0,
  moves: still('butterfly', { lean: [22, 0], lk: [-1, 0.05, 0.2], rk: [1, 0.05, 0.2] }, { lean: [12, 0], lk: [-1, 0.25, 0.2], rk: [1, 0.25, 0.2] }),
};
const hipFlexor: ExAnim = {
  base: at({ drop: 0.45, lean: [-4, 0], lf: [-0.12, 0.07, 0.48], rf: [0.12, 0.07, -0.62], rk: [0, -1, 0.3], hands: 'neck', lh: [-0.2, -0.5, 0.2], rh: [0.2, -0.5, 0.15], le: [-1, 0, 0], re: [1, 0, 0] }),
  camera: SIDE, rest: 0,
  moves: still('hip-flexor', { root: [0, 0, 0.08], lean: [-8, 0] }, { root: [0, 0, 0], lean: [-4, 0] }),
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
  camera: SIDE, rest: 0, scene: { lines: [[[0, 0, 0.66], [0, 2, 0.66], 0.06]] },
  moves: still('wall-calf', { root: [0, 0, 0.05], drop: 0.06 }, { root: [0, 0, 0], drop: 0.02 }),
};
const adductor: ExAnim = {
  base: at({ lf: [-0.55, 0.07, 0], rf: [0.55, 0.07, 0], lk: [-1, 0, 0.6], rk: [1, 0, 0.2], feet: [30, 30], drop: 0.2, hands: 'neck', lh: [-0.3, -0.62, 0.15], rh: [0.3, -0.62, 0.15], le: [-1, 0, 0], re: [1, 0, 0] }),
  camera: FRONT, rest: 0.2,
  moves: [{ id: 'adductor', dur: 1, hold: 0.5, keys: [{ drop: 0.38, root: [-0.3, 0, 0], lean: [14, 0] }, { drop: 0.2, root: [0, 0, 0], lean: [0, 0] }] }],
};

export const MOBILITY_ANIMS: Record<string, ExAnim> = {
  'arm-circles': armCircles, 'pass-throughs': passThroughs, 'wall-slides': wallSlides, 'standing-hip-circles': hipCircles,
  'lunge-rotation': lungeRotation, 'deep-squat-hold': deepSquat, 'leg-swings': legSwings, 'active-hamstring-lower': hamstringLower,
  'cross-body-shoulder': crossBody, 'overhead-triceps-stretch': tricepsStretch, 'childs-pose': childsPose, butterfly,
  'hip-flexor-lunge': hipFlexor, 'standing-hamstring': standingHamstring, 'standing-quad': standingQuad, 'wall-calf': wallCalf,
  'adductor-stretch': adductor, 'lat-hang-stretch': { ...EXERCISE_ANIMS.pullup, moves: [] },
};

/** El dibujo de un movimiento de movilidad o estiramiento, si lo tiene. */
export const mobilityAnim = (id: string): ExAnim | null => MOBILITY_ANIMS[id] ?? null;
