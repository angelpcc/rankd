// Abdomen, oblicuos y cuello.
import { ALL_FOURS, arms, at, CHAIR, feet, flip, KNEELING, legs, ON_BACK, onToes, PULL_BAR, rep, rope, SEATED, SIDE, still, torso, walk, type ExAnim } from './kit';
import type { Camera, Move, Pose, V3 } from './rig';
import { cable, frame, on, type Thing } from './things';

const FLOOR: Camera = { yaw: -82, pitch: 9 };

// ── Boca arriba ──
const HEAD_HANDS = arms([0.14, 0.17, -0.03], [1, 0.3, 0.3]);
const LIE = torso({ ...ON_BACK, hands: 'torso', ...HEAD_HANDS });
const crunch: ExAnim = { base: LIE, camera: FLOOR, moves: [rep('crunch', { lean: [-62, 0], arch: [0.01, 0.05], nod: [16, 0] }, 0.8, 0.25)] };
const FLAT = torso({ ...ON_BACK, hands: 'torso', drop: 0.83, root: [0, 0, 0] });
const situpBall: ExAnim = {
  base: { ...FLAT, ...feet([0.14, 0.07, 0.48], [0, 1, 0.3]), ...arms([0.08, -0.22, 0.22], [1, -0.8, 0]) }, camera: FLOOR, scene: [{ t: 'ball', at: on('hands', [0, 0.03, 0]), r: 0.12 }],
  moves: [rep('situp', { lean: [2, 0], arch: [0.02, 0.03] }, 1, 0.2)], peak: -1,
};
const vUp: ExAnim = {
  base: { ...FLAT, ...legs(90, 1, 2), ...arms([0.16, 0.5, 0.04], [1, 0, 0.2]) }, camera: FLOOR,
  moves: [rep('v-up', { lean: [-42, 0], ...legs(136, 1, 4), ...arms([0.12, 0.1, 0.55], [1, -0.4, 0]), nod: [10, 0] }, 0.8, 0.2)],
};
const legRaise: ExAnim = {
  base: { ...FLAT, ...legs(93, 1, 3), ...arms([0.24, -0.6, -0.04], [1, 0, 0]) }, camera: FLOOR,
  moves: [rep('leg-raise', legs(176, 1, 6), 1.1, 0.15)],
};
const HOLLOW = { ...FLAT, lean: [-72, 0] as [number, number], arch: [0, 0.03] as [number, number], nod: [14, 0] as [number, number], ...legs(102, 1, 3), ...arms([0.15, 0.49, 0.12], [1, 0, 0.2]) };
const hollow: ExAnim = { base: HOLLOW, camera: FLOOR, rest: 0, moves: still('hollow', { lean: [-68, 0], ...legs(105, 1, 3) }, { lean: [-72, 0], ...legs(102, 1, 3) }, 1.3) };
const BUG = { ...FLAT, ...legs(180, 2, 90), ...arms([0.19, -0.05, 0.56], [1, 0, 0]) };
const deadBug: ExAnim = {
  base: BUG, camera: { yaw: -76, pitch: 14 }, rest: 0.1,
  moves: [
    { id: 'dead-bug', dur: 0.9, hold: 0.25, keys: [{ lf: [96, -2, 4], rh: [0.17, 0.5, 0.06] }] }, { id: 'dead-bug', dur: 0.8, keys: [{}] },
    { id: 'dead-bug', dur: 0.9, hold: 0.25, keys: [{ rf: [96, 2, 4], lh: [-0.17, 0.5, 0.06] }] }, { id: 'dead-bug', dur: 0.8, keys: [{}] },
  ],
};
/** Las piernas juntas, rectas, caen a un lado `deg` grados desde la vertical. */
const wiper = (deg: number): Partial<Pose> => {
  const a = (deg * Math.PI) / 180, foot = (x: number): V3 => [x + 0.88 * Math.sin(a), 0.14 + 0.88 * Math.cos(a), 0.06];
  return { hip: 0, axis: 'body', lf: foot(-0.06), rf: foot(0.06), lk: [0, 0, 1], rk: [0, 0, 1], lt: [Math.sin(a), Math.cos(a), 0.2], rt: [Math.sin(a), Math.cos(a), 0.2] };
};
const wipers: ExAnim = {
  base: { ...FLAT, ...wiper(0), ...arms([0.72, -0.08, -0.03], [0, -1, 0]) }, camera: { yaw: -24, pitch: 28 }, rest: 0,
  moves: [
    { id: 'wipers', dur: 0.5, flow: true, hold: 0.1, keys: [wiper(32), wiper(62)] }, { id: 'wipers', dur: 0.5, flow: true, hold: 0.1, keys: [wiper(32), wiper(0), wiper(-32), wiper(-62)] },
    { id: 'wipers', dur: 0.5, flow: true, keys: [wiper(-32), wiper(0)] },
  ], peak: 1,
};
// Sentado sobre los isquios: gira el tronco entero, no solo los brazos.
const TWIST_BASE = torso({ drop: 0.82, lean: [-40, 0], nod: [16, 0], arch: [0.01, 0.02], ...arms([0.03, -0.3, 0.36], [1, -0.6, 0]), ...feet([0.12, 0.07, 0.56], [0, 1, 0.2]) });
const turned: Partial<Pose> = { yaw: 56, ...arms([0.03, -0.42, 0.32], [1, -0.4, 0]) };
const russianTwist: ExAnim = { base: TWIST_BASE, camera: { yaw: -54, pitch: 12 }, rest: 0, moves: [{ id: 'twist', dur: 0.8, hold: 0.05, keys: [turned, { ...turned, yaw: -56 }] }] };

// ── Planchas ──
const board = (tilt: number, toe: V3): Partial<Pose> => {
  const a = (tilt * Math.PI) / 180;
  return { drop: 0.95 - (toe[1] + 0.9 * Math.sin(a)), root: [0, 0, toe[2] + 0.9 * Math.cos(a)], lean: [90 - tilt, 0] };
};
const TOE = onToes(0.1, 0.02, -0.78, -60);
const HOLD: Partial<Pose> = { ...feet(TOE, [0, -1, 0.2]), toes: [-60, -60], nod: [-10, 0], lw: [0, -0.1, 1], rw: [0, -0.1, 1] };
const plank: ExAnim = {
  base: at({ ...HOLD, ...board(9, TOE), ...arms([0.2, 0.04, 0.78], [0, -1, -0.4]) }), camera: FLOOR, rest: 0,
  moves: still('plank', { arch: [0.012, 0.006] }, { arch: [0, 0] }, 1.4),
};
const HIGH = at({ ...HOLD, lk: [0, -0.4, 1], rk: [0, -0.4, 1], ...board(18, TOE), ...arms([0.22, 0.05, 0.42], [0.5, 0.2, -1]) });
const TAP: Partial<Pose> = { rh: [-0.14, 0.5, 0.44], re: [0.4, -1, 0], rw: [-1, 0.2, 0.2], lean: [72, -3] };
const shoulderTap: ExAnim = {
  base: HIGH, camera: { yaw: -58, pitch: 9 }, rest: 0.1,
  moves: [{ id: 'plank', dur: 0.4, hold: 0.05, keys: [TAP, {}, flip(TAP), {}] }],
};
const climbers: ExAnim = {
  base: { ...HIGH, drop: HIGH.drop - 0.05, lean: [HIGH.lean[0] + 6, 0] }, camera: FLOOR, rest: 0,
  moves: [{ id: 'climbers', dur: 0.26, loop: true, keys: [
    { rf: [0.1, 0.24, 0.02], rk: [0, -0.4, 1], toes: [-60, -40] }, { rf: [0.1, 0.38, -0.34], lf: [-0.1, 0.38, -0.34], toes: [-60, -60] },
    { lf: [-0.1, 0.24, 0.02], lk: [0, -0.4, 1], toes: [-40, -60] }, { rf: [0.1, 0.38, -0.34], lf: [-0.1, 0.38, -0.34], toes: [-60, -60] },
  ] }],
};
const sidePlank: ExAnim = {
  base: at({ axis: 'body', drop: 0.59, lean: [0, 73.5], rh: [0.5, 0.04, 0.27], re: [0, -1, 0], rw: [0, 0, 1], lh: [0.36, 1.24, 0], le: [0.3, 0, -1], ...feet([0, 0, 0], [0, 0, 1]), lf: [-0.86, 0.17, 0.01], rf: [-0.86, 0.07, -0.02], lt: [0, 0.1, 1], rt: [0, 0.1, 1] }), camera: { yaw: 14, pitch: 7 },
  moves: [{ id: 'side-plank', dur: 1, hold: 0.1, keys: [{ drop: 0.72, lean: [0, 60] }, { drop: 0.59, lean: [0, 73.5] }] }],
};
const abWheel: ExAnim = {
  base: at({ ...KNEELING, hands: 'world', drop: 0.44, root: [0, 0, 0.0], lean: [64, 0], nod: [4, 0], arch: [0.03, 0.03], ...arms([0.14, 0.12, 0.5], [0.6, 0, -1]) }), camera: SIDE,
  scene: [{ t: 'bar', half: 0.2 }, { t: 'disc', at: on('hands'), r: 0.1, front: true }],
  moves: [{ id: 'ab-wheel', dur: 1.2, hold: 0.15, keys: [{ drop: 0.65, root: [0, 0, 0.4], lean: [78, 0], arch: [0.01, 0.01], ...arms([0.14, 0.12, 1.36], [0.6, 0, -1]) }] }],
};
const birdDog: ExAnim = {
  base: ALL_FOURS, camera: FLOOR, rest: 0,
  moves: [
    { id: 'bird-dog', dur: 0.8, hold: 0.5, keys: [{ lh: [-0.18, 0.6, 0.94], le: [-1, -0.3, 0], rf: [0.11, 0.54, -0.98], rt: [0, -0.5, -1] }, {}] },
    { id: 'bird-dog', dur: 0.8, hold: 0.2, keys: [{ rh: [0.18, 0.6, 0.94], re: [1, -0.3, 0], lf: [-0.11, 0.54, -0.98], lt: [0, -0.5, -1] }, {}] },
  ],
};
// El oso: rodillas a un palmo del suelo, mano y pie contrarios a la vez.
const bear = (s: number): Partial<Pose> => ({ rh: [0.18, 0.06, 0.4 + 0.12 * s], lh: [-0.18, 0.06, 0.4 - 0.12 * s] });
const BEAR_WALK = walk(at({ ...ALL_FOURS, drop: 0.41, root: [0, 0, -0.1], lean: [87, 0], toes: [-55, -55], lt: undefined, rt: undefined, ...feet([0.12, 0.17, -0.42], [0, -1, 0.8]) }), { step: 0.12, lift: 0.07, dur: 0.36, x: 0.12, z: -0.46, y: 0.16 });
const bearCrawl: ExAnim = {
  ...BEAR_WALK, camera: { yaw: -72, pitch: 10 }, base: { ...BEAR_WALK.base, ...bear(1) },
  moves: [{ ...BEAR_WALK.moves[0], keys: BEAR_WALK.moves[0].keys.map((k, i) => ({ ...k, ...[bear(1), { rh: [0.18, 0.06, 0.4], lh: [-0.18, 0.15, 0.4] }, bear(-1), { rh: [0.18, 0.15, 0.4], lh: [-0.18, 0.06, 0.4] }][i] } as Partial<Pose>)) }],
};

// ── Colgado de la barra ──
const HANG = at({ drop: -0.27, lh: [-0.27, 2.24, 0], rh: [0.27, 2.24, 0], le: [-0.5, -1, 0], re: [0.5, -1, 0], ...legs(2, 1, 6) });
const kneeRaise: ExAnim = { base: HANG, camera: { yaw: -74, pitch: 4 }, scene: PULL_BAR, moves: [rep('knee-raise', { drop: -0.28, root: [0, 0, 0.14], lean: [-16, 0], arch: [0.04, 0.03], nod: [14, 0], ...legs(118, 1, 112) }, 0.9, 0.2)] };
const hangingRaise: ExAnim = { base: HANG, camera: { yaw: -74, pitch: 4 }, scene: PULL_BAR, moves: [rep('leg-raise', { drop: -0.28, root: [0, 0, 0.14], lean: [-16, 0], arch: [0.03, 0.02], nod: [12, 0], ...legs(100, 1, 4) }, 1, 0.2)] };

// ── Poleas y máquinas ──
const cableCrunch: ExAnim = {
  base: { ...KNEELING, root: [0, 0, -0.06], lean: [14, 0], nod: [8, 0], ...arms([0.11, 0.16, 0.12], [0.5, -1, 0.7]) }, camera: SIDE, scene: rope([0, 2.1, 0.5], [0, 0.12, 0.06]),
  moves: [rep('crunch', { lean: [72, 0], arch: [0.06, 0.1], nod: [34, 0] }, 0.9, 0.3)], peak: -1,
};
const machineCrunch: ExAnim = {
  base: { ...SEATED, lean: [-8, 0], ...arms([0.17, 0.14, 0.12], [0.5, -1, 0.7]) }, camera: SIDE,
  scene: [...CHAIR, frame([0.3, 0.72, 0], on('rh', [0.1, 0.02, -0.02]), 0.045), frame([-0.3, 0.72, 0], on('lh', [-0.1, 0.02, -0.02]), 0.045), { t: 'disc', at: [0.14, 0.2, 0.56], r: 0.055, front: true }],
  moves: [rep('crunch', { lean: [42, 0], arch: [0.05, 0.08], nod: [20, 0] }, 0.9, 0.3)], peak: -1,
};
const POST = (y: number): Thing[] => [frame([-1.15, 0, 0.12], [-1.15, 2.15, 0.12], 0.05), cable([-1.15, y, 0.12], on('hands'))];
const STANCE = { ...feet([0.2, 0.07, 0]), drop: 0.03, feet: [10, 10] as [number, number] };
const pallof: ExAnim = {
  base: torso({ ...STANCE, ...arms([0.03, -0.2, 0.17], [1, -0.7, 0]) }), camera: { yaw: -34, pitch: 8 }, scene: POST(1.28),
  moves: [rep('pallof', arms([0.03, -0.17, 0.52], [1, -0.7, 0]), 0.8, 0.7)],
};
const chop: ExAnim = {
  base: torso({ ...STANCE, yaw: -42, hip: -12, lean: [-2, -4], ...arms([0.03, 0.3, 0.44], [1, -0.5, 0]) }), camera: { yaw: -14, pitch: 6 }, scene: POST(2.1),
  moves: [rep('chop', { yaw: 46, hip: 16, drop: 0.12, lean: [20, 4], ...arms([0.03, -0.42, 0.38], [1, -0.4, 0]) }, 0.8, 0.25)],
};
const lift: ExAnim = {
  base: torso({ ...STANCE, yaw: -44, hip: -14, drop: 0.14, lean: [20, -4], ...arms([0.03, -0.44, 0.36], [1, -0.4, 0]) }), camera: { yaw: -14, pitch: 6 }, scene: POST(0.12),
  moves: [rep('lift', { yaw: 44, hip: 14, drop: 0.0, lean: [-2, 4], ...arms([0.03, 0.3, 0.44], [1, -0.5, 0]) }, 0.8, 0.25)],
};
const cableTwist: ExAnim = {
  base: torso({ ...STANCE, yaw: -40, ...arms([0.03, -0.12, 0.53], [1, -0.6, 0]) }), camera: { yaw: -20, pitch: 12 }, scene: POST(1.32),
  moves: [rep('cable-twist', { yaw: 52, hip: 8 }, 0.8, 0.25)],
};
// La barra describe un arco de cadera a cadera pasando por arriba.
const mineSide = (s: number): Partial<Pose> => ({ yaw: 48 * s, hip: 26 * s, drop: 0.06, lean: [10, 4 * s], ...arms([0.05, -0.4, 0.38], [1, -0.3, 0]), toes: s > 0 ? [-34, 0] : [0, -34], ...feet([0.2, 0.07, 0]), ...(s > 0 ? { lf: onToes(-0.2, 0.02, 0.13, -34) } : { rf: onToes(0.2, 0.02, 0.13, -34) }) });
const MINE_TOP: Partial<Pose> = { yaw: 0, hip: 0, drop: 0, lean: [4, 0], ...arms([0.05, 0.02, 0.54], [1, -0.5, 0]), toes: [0, 0] };
const landmineTwist: ExAnim = {
  base: torso({ ...STANCE, ...MINE_TOP }), camera: { yaw: -26, pitch: 8 }, scene: [{ t: 'mine', from: [0, 0.04, 1.45], to: on('hands'), past: 0.08 }], rest: 0, peak: 1,
  moves: [{ id: 'landmine-twist', dur: 0.55, loop: true, keys: [MINE_TOP, mineSide(1), MINE_TOP, mineSide(-1)] }],
};

// ── Cuello: de cerca ──
const CLOSE: [number, number, number, number] = [-0.62, -1.95, 1.24, 1.02];
const NECK_CAM: Camera = { yaw: -34, pitch: 5 };
const push = (p: Partial<Pose>, hold = 1): Move => ({ id: 'neck', dur: 0.45, hold, keys: [p] });
const REST: Move = { id: 'neck', dur: 0.4, keys: [{}] };
// La mano empuja y la cabeza no se mueve: frente, nuca y los dos lados.
const FOREHEAD: Partial<Pose> = { lh: [-0.11, 0.2, 0.17], le: [-1, -0.25, 0.1], lw: [1, 0.35, -0.15] };
const NAPE: Partial<Pose> = { lh: [-0.13, 0.18, -0.09], le: [-1, 0.1, 0.1], lw: [1, 0.3, -0.2] };
const TEMPLE: Partial<Pose> = { rh: [0.18, 0.13, 0.04], re: [1, -0.5, 0], rw: [-0.25, 1, 0] };
const neckIso: ExAnim = { base: torso({}), camera: NECK_CAM, view: CLOSE, rest: 0.2, moves: [push(FOREHEAD), REST, push(NAPE), REST, push(TEMPLE), REST, push(flip(TEMPLE))] };
const neckSide: ExAnim = { base: torso({}), camera: { yaw: -12, pitch: 5 }, view: CLOSE, rest: 0.4, moves: [push(TEMPLE, 1.8), REST, push(flip(TEMPLE), 1.8)] };
const neckBand: ExAnim = {
  base: torso({ nod: [-16, 0], lh: [-0.21, -0.5, 0.08], rh: [0.21, -0.5, 0.08], le: [-1, 0.2, -0.3], re: [1, 0.2, -0.3] }), camera: { yaw: -80, pitch: 5 }, view: [-0.72, -1.95, 1.34, 1.02],
  scene: [frame([0, 0, -0.95], [0, 2.1, -0.95], 0.05), { t: 'band', a: [0, 1.68, -0.95], b: on('head', [0.08, 0.03, -0.06]) }, { t: 'band', a: on('head', [0.1, 0.03, -0.07]), b: on('head', [0.07, 0.03, 0.1]) }],
  moves: [rep('neck', { nod: [30, 0] }, 1.2, 0.35)],
};
// Puente: el peso va a los hombros y las manos; la coronilla solo acompaña.
const wrestlerBridge: ExAnim = {
  base: at({ ...ON_BACK, lh: [-0.2, 0.05, -0.6], rh: [0.2, 0.05, -0.6], le: [-0.4, 1, 0], re: [0.4, 1, 0], lw: [0, 0, 1], rw: [0, 0, 1] }), camera: { yaw: -80, pitch: 9 },
  moves: [{ id: 'bridge', dur: 1, hold: 0.7, keys: [{ drop: 0.5, root: [0, 0, 0], lean: [-131, 0], nod: [38, 0] }, { drop: 0.42, root: [0, 0, -0.02], lean: [-124, 0], arch: [-0.04, -0.03], nod: [-42, 0] }] }], peak: 1,
};

export const CORE = {
  crunch, situpBall, vUp, legRaise, hollow, deadBug, wipers, russianTwist, plank, shoulderTap, climbers, sidePlank, abWheel, birdDog, bearCrawl,
  kneeRaise, hangingRaise, cableCrunch, machineCrunch, pallof, chop, lift, cableTwist, landmineTwist, neckIso, neckSide, neckBand, wrestlerBridge,
} satisfies Record<string, ExAnim>;
