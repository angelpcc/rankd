// Potencia y cuerpo entero: halterofilia, balón, trineo, neumático, combinados.
import { arms, armUp, at, BARBELL, DUMBBELLS, feet, held, NEUTRAL, onToes, SIDE, torso, walk, type ExAnim } from './kit';
import type { Move, Pose, V3 } from './rig';
import { GUARD, strikeMoves } from './strikes';
import { frame, on, wall, type Thing } from './things';

// ── Barra: cargada, tirón, arrancada ──
// La barra sube pegada al cuerpo; todas las posturas dicen dónde está la barra.
const TIP: Partial<Pose> = { ...feet(onToes(0.13, 0.02, 0.13, -38)), toes: [-38, -38] };
const oly = (g: number) => {
  const bar = (y: number, z: number, elbow: V3 = [0.3, 0, -1]) => arms([g, y, z], elbow);
  return {
    floor: { drop: g > 0.4 ? 0.5 : 0.44, root: [0, 0, -0.24], lean: [g > 0.4 ? 54 : 52, 0], nod: [-22, 0], ...bar(0.23, 0.12) } as Partial<Pose>,
    knee: { drop: 0.2, root: [0, 0, -0.24], lean: [50, 0], nod: [-20, 0], ...bar(0.52, 0.13) } as Partial<Pose>,
    pull: { ...TIP, drop: -0.08, root: [0, 0, 0.02], lean: [-6, 0], shrug: 0.06, ...bar(g > 0.4 ? 1.12 : 0.98, 0.13, [1, 0.3, -0.3]) } as Partial<Pose>,
    high: { ...TIP, drop: 0.0, root: [0, 0, -0.03], lean: [2, 0], ...bar(g > 0.4 ? 1.42 : 1.22, 0.2, [1, 0.6, 0]) } as Partial<Pose>,
    hang: { drop: 0.04, root: [0, 0, -0.06], lean: [16, 0], ...bar(0.82, 0.14) } as Partial<Pose>,
  };
};
const C = oly(0.27), S = oly(0.44);
const START = (p: Partial<Pose>): Pose => at({ ...feet([0.13, 0.07, 0]), toes: [0, 0], ...p });
/** La barra apoyada en los hombros, con los codos por delante. */
const rackAt = (neckY: number, z: number): Partial<Pose> => arms([0.25, neckY - 0.03, z + 0.13], [0.25, -0.35, 1]);
const CATCH: Partial<Pose> = { ...feet([0.19, 0.07, 0], [0.3, 0, 1]), drop: 0.2, root: [0, 0, -0.1], lean: [12, 0], ...rackAt(1.24, 0.0) };
const STOOD: Partial<Pose> = { ...feet([0.19, 0.07, 0]), drop: -0.01, root: [0, 0, 0], lean: [0, 0], nod: [0, 0], ...rackAt(1.46, 0) };
const TIMES = [0.55, 0.22, 0.2, 0.2];
const LOWER: Move = { id: 'lower', dur: 0.5, keys: [C.hang] };
const clean: ExAnim = {
  base: START(C.floor), camera: SIDE, scene: [BARBELL], rest: 0.6, peak: 3,
  moves: [{ id: 'clean', dur: 0.4, times: TIMES, flow: true, hold: 0.2, keys: [C.knee, C.pull, C.high, CATCH] }, { id: 'clean', dur: 0.5, hold: 0.35, keys: [STOOD] }, LOWER],
};
const cleanPull: ExAnim = {
  base: START(C.floor), camera: SIDE, scene: [BARBELL], rest: 0.6, peak: 1,
  moves: [{ id: 'clean', dur: 0.4, times: [0.6, 0.24], flow: true, hold: 0.12, keys: [C.knee, C.pull] }, LOWER],
};
const cleanPress: ExAnim = {
  ...clean, moves: [...clean.moves.slice(0, 2), { id: 'press', dur: 0.6, hold: 0.35, keys: [{ ...STOOD, ...arms([0.25, 1.99, 0.0], [1, 0, 0]) }, STOOD] }, LOWER],
};
const OVERHEAD: Partial<Pose> = { ...feet([0.19, 0.07, 0], [0.35, 0, 1]), drop: 0.44, root: [0, 0, -0.16], lean: [30, 0], nod: [-20, 0], ...arms([0.46, 1.42, 0.08], [1, 0, 0]) };
const snatch: ExAnim = {
  base: START(S.floor), camera: { yaw: -76, pitch: 6 }, scene: [BARBELL], rest: 0.6, peak: 3,
  moves: [
    { id: 'snatch', dur: 0.4, times: [0.55, 0.22, 0.22, 0.24], flow: true, hold: 0.25, keys: [S.knee, S.pull, S.high, OVERHEAD] },
    { id: 'snatch', dur: 0.7, hold: 0.35, keys: [{ ...STOOD, ...arms([0.46, 1.92, 0.02], [1, 0, 0]) }] }, { id: 'lower', dur: 0.6, keys: [S.hang] },
  ],
};

// ── Balón medicinal ──
const R = 0.13;
const ball: Thing = { t: 'ball', at: on('item'), r: R };
const HOLD = arms([0.1, -0.24, 0.26], [1, -0.8, 0]);
const ballBase = held(torso({ ...feet([0.16, 0.07, 0]), toes: [0, 0], drop: 0, ...HOLD }));
const hold = (p: Partial<Pose>) => held({ ...ballBase, ...p });
const ballSlam: ExAnim = {
  base: ballBase, camera: SIDE, scene: [ball], rest: 0.3, peak: 0,
  moves: [{ id: 'slam', dur: 0.4, times: [0.5, 0.2, 0.16, 0.4], keys: [
    hold({ ...TIP, drop: -0.08, lean: [-8, 0], ...arms([0.1, 0.48, 0.08], [1, 0.2, 0.3]) }),
    { ...ballBase, drop: 0.2, root: [0, 0, -0.16], lean: [58, 0], ...arms([0.1, -0.2, 0.52], [1, -0.4, 0]), item: [0, R, 0.44] },
    { ...ballBase, drop: 0.34, root: [0, 0, -0.18], lean: [50, 0], ...arms([0.11, -0.36, 0.42], [1, -0.4, 0]), item: [0, 0.34, 0.4] },
    hold({ drop: 0.3, root: [0, 0, -0.16], lean: [40, 0], ...arms([0.11, -0.4, 0.38], [1, -0.4, 0]) }),
  ] }],
};
const PASS = arms([0.1, -0.1, 0.54], [1, -0.6, 0]);
const chestThrow: ExAnim = {
  base: hold({ drop: 0.05, lean: [4, 0] }), camera: { yaw: -80, pitch: 6 }, scene: [wall('z', 1.45), ball], rest: 0.1, peak: 0,
  moves: [{ id: 'throw', dur: 0.2, times: [0.2, 0.2, 0.28, 0.35], keys: [
    hold({ drop: 0.0, lean: [10, 0], ...PASS }), { ...ballBase, drop: 0.0, lean: [10, 0], ...PASS, item: [0, 1.38, 1.45 - R] },
    hold({ drop: 0.03, lean: [8, 0], ...PASS }), hold({ drop: 0.05, lean: [4, 0] }),
  ] }],
};
// De lado a la pared: la cadera arranca y los brazos solo acompañan.
const WIND: Partial<Pose> = { yaw: -46, hip: -20, drop: 0.12, lean: [14, -4], ...arms([0.1, -0.44, 0.28], [1, -0.6, 0]), ...feet([0.24, 0.07, 0]) };
const RELEASE: Partial<Pose> = { yaw: 62, hip: 38, drop: 0.04, lean: [6, 6], ...arms([0.1, -0.14, 0.52], [1, -0.6, 0]), rf: [0.24, 0.07, 0], lf: onToes(-0.24, 0.02, 0.13, -34), toes: [-34, 0], feet: [-50, 20] };
const rotationalThrow: ExAnim = {
  base: hold(WIND), camera: { yaw: -16, pitch: 8 }, scene: [wall('x', 1.5, { from: -0.5, to: 0.8 }), ball], rest: 0.2, peak: 0,
  moves: [{ id: 'throw', dur: 0.25, times: [0.28, 0.2, 0.3, 0.55], keys: [hold(RELEASE), { ...ballBase, ...RELEASE, item: [1.5 - R, 1.22, 0.34] }, hold({ ...RELEASE, drop: 0.07 }), hold(WIND)] }],
};
const CHEST = arms([0.11, -0.12, 0.22], [0.5, -1, 0.2]);
const wallBall: ExAnim = {
  base: hold({ ...CHEST, ...feet([0.18, 0.07, 0], [0.35, 0, 1]) }), camera: { yaw: -78, pitch: 6 }, scene: [wall('z', 0.62, { h: 2.9 }), frame([-0.25, 2.55, 0.6], [0.25, 2.55, 0.6], 0.05), ball], rest: 0, peak: 0,
  moves: [{ id: 'wall-ball', dur: 0.5, times: [0.7, 0.45, 0.3, 0.35, 0.25], keys: [
    hold({ ...CHEST, ...feet([0.18, 0.07, 0], [0.35, 0, 1]), drop: 0.48, root: [0, 0, -0.14], lean: [26, 0], nod: [-18, 0] }),
    hold({ ...feet(onToes(0.18, 0.02, 0.13, -36)), toes: [-36, -36], drop: -0.08, nod: [-20, 0], ...arms([0.11, 0.48, 0.16], [1, -0.3, 0.2]) }),
    { ...ballBase, ...feet([0.18, 0.07, 0]), drop: -0.02, nod: [-24, 0], ...arms([0.13, 0.44, 0.18], [1, -0.3, 0.2]), item: [0, 2.55, 0.62 - R] },
    hold({ ...feet([0.18, 0.07, 0]), drop: 0.0, nod: [-16, 0], ...arms([0.11, 0.36, 0.24], [1, -0.3, 0.2]) }), hold({ ...CHEST, ...feet([0.18, 0.07, 0], [0.35, 0, 1]) }),
  ] }],
};

// ── Trineo, neumático y mazo ──
const SLED = (z: number): Thing[] => [frame([-0.24, 0.06, z], [-0.24, 0.06, z + 0.85], 0.06), frame([0.24, 0.06, z], [0.24, 0.06, z + 0.85], 0.06), frame([-0.24, 0.24, z + 0.42], [0.24, 0.24, z + 0.42], 0.05), { t: 'disc', at: [0.2, 0.26, z + 0.42], r: 0.19 }];
const PUSH_WALK = walk(at({ drop: 0.16, root: [0, 0, -0.26], lean: [52, 0], nod: [-22, 0], ...arms([0.24, 0.92, 0.7], [0.4, -1, 0]), toes: [-38, -38] }), { step: 0.24, lift: 0.1, dur: 0.3, z: -0.62, y: 0.13 });
const sledPush: ExAnim = {
  ...PUSH_WALK, camera: { yaw: -80, pitch: 8 },
  scene: [frame([-0.24, 0.06, 0.74], [-0.24, 1.04, 0.74], 0.05), frame([0.24, 0.06, 0.74], [0.24, 1.04, 0.74], 0.05), ...SLED(0.66)],
};
// Tira del trineo andando hacia atrás, con los brazos estirados.
const DRAG = walk(at({ drop: 0.16, root: [0, 0, -0.14], lean: [-14, 0], ...arms([0.12, 1.0, 0.24], [0.4, -1, -0.2]), toes: [0, 0] }), { step: 0.2, lift: 0.07, dur: 0.38, z: 0.06 });
const sledDrag: ExAnim = {
  ...DRAG, camera: { yaw: -80, pitch: 8 }, ground: -DRAG.ground!, moves: [{ ...DRAG.moves[0], keys: [...DRAG.moves[0].keys].reverse() }],
  scene: [frame([0, 0.2, 1.24], on('lh'), 0.022), frame([0, 0.2, 1.24], on('rh'), 0.022), ...SLED(1.2)],
};
// El neumático gira sobre su borde lejano. `item` es el borde que se levanta.
const FAR: V3 = [0, 0.13, 1.5];
const edge = (deg: number): V3 => { const a = (deg * Math.PI) / 180; return [0, FAR[1] + 1.05 * Math.sin(a), FAR[2] - 1.05 * Math.cos(a)]; };
const grip = (deg: number, dy = -0.08, dz = -0.02) => { const [, y, z] = edge(deg); return arms([0.25, y + dy, z + dz], [0.6, -1, -0.3]); };
const tireFlip: ExAnim = {
  base: at({ toes: [0, 0], ...feet([0.2, 0.07, -0.08]), drop: 0.44, root: [0, 0, -0.2], lean: [50, 0], nod: [-20, 0], ...grip(0), item: edge(0) }), camera: { yaw: -84, pitch: 6 }, scene: [{ t: 'tire', a: FAR, b: on('item'), w: 0.27 }], rest: 0.5, peak: 1,
  moves: [
    { id: 'tire-flip', dur: 0.5, times: [0.6, 0.5, 0.45], flow: true, cut: true, keys: [
      { drop: 0.16, root: [0, 0, -0.06], lean: [38, 0], ...feet([0.2, 0.07, -0.08]), ...grip(34), item: edge(34) },
      { drop: 0.08, root: [0, 0, 0.42], lean: [22, 0], lf: [-0.16, 0.07, 0.62], rf: onToes(0.16, 0.02, 0.16, -40), toes: [0, -40], ...grip(68, 0, -0.1), item: edge(68) },
      { drop: 0.04, root: [0, 0, 0.72], lean: [24, 0], lf: [-0.16, 0.07, 0.86], rf: onToes(0.16, 0.02, 0.4, -40), toes: [0, -40], ...arms([0.22, 1.14, 1.34], [0.6, -1, 0]), item: edge(94) },
    ] },
    { id: 'tire-flip', dur: 0.5, cut: true, hold: 0.5, keys: [{ root: [0, 0, 0.72], drop: 0, lf: [-0.16, 0.07, 0.8], rf: [0.16, 0.07, 0.64], toes: [0, 0], lean: [4, 0], ...arms([0.22, 0.9, 0.86], [0, -0.2, -1]), item: edge(180) }] },
  ],
};
const HIT: Partial<Pose> = { drop: 0.18, root: [0, 0, -0.06], lean: [40, 0], lh: [-0.03, 0.72, 0.42], rh: [0.03, 0.78, 0.5], le: [-0.6, -0.4, -0.6], re: [0.8, -0.4, -0.6], item: [0, 0.36, 0.98] };
const sledgehammer: ExAnim = {
  base: at({ ...feet([0.2, 0.07, 0]), feet: [14, 14], drop: 0.06, root: [0, 0, -0.04], lean: [12, 0], toes: [0, 0], lh: [-0.02, 0.98, 0.32], rh: [0.06, 1.12, 0.5], le: [-0.6, -1, -0.3], re: [0.8, -1, -0.2], item: [0.1, 1.42, 0.8] }),
  camera: { yaw: -76, pitch: 8 }, scene: [{ t: 'tire', a: [0, 0.14, 0.72], b: [0, 0.14, 1.36], w: 0.27 }, { t: 'hammer' }], rest: 0.2, peak: 2,
  moves: [{ id: 'sledgehammer', dur: 0.3, times: [0.5, 0.3, 0.16, 0.16], flow: true, hold: 0.1, keys: [
    { yaw: 22, lean: [-4, 6], drop: 0.0, lh: [0.08, 1.42, 0.24], rh: [0.3, 1.66, -0.06], le: [-0.4, -1, 0.4], re: [1, 0, -0.2], item: [0.42, 1.76, -0.5] },
    { yaw: 0, lean: [-2, 0], drop: -0.06, ...feet(onToes(0.2, 0.02, 0.13, -34)), toes: [-34, -34], lh: [-0.02, 1.86, 0.2], rh: [0.04, 1.96, 0.1], le: [-1, 0.2, 0.2], re: [1, 0.2, 0.2], item: [0.04, 2.34, -0.24] },
    { drop: 0.08, lean: [20, 0], lh: [-0.03, 1.36, 0.6], rh: [0.03, 1.46, 0.62], le: [-0.8, -0.4, 0], re: [0.8, -0.4, 0], item: [0, 1.46, 1.16] }, HIT,
  ] }],
};
const bandPunch: ExAnim = { base: GUARD, camera: { yaw: -58, pitch: 8 }, scene: [frame([0.3, 0, -1.15], [0.3, 1.9, -1.15], 0.05), { t: 'band', a: [0.3, 1.32, -1.15], b: on('rh') }], rest: 0.4, moves: strikeMoves(['2']) };
const shadow: ExAnim = { base: GUARD, scene: DUMBBELLS, moves: strikeMoves(['1', '2', '3', '2']) };

// ── Pesa rusa ──
const swing: ExAnim = {
  base: torso({ ...feet([0.2, 0.07, 0]), feet: [14, 14], ...arms([0.04, -0.62, 0.1], [1, 0, 0]) }), scene: [{ t: 'bell', at: 'hands' }], camera: SIDE, rest: 0, peak: 1,
  moves: [{ id: 'swing', dur: 0.55, keys: [
    { drop: 0.14, root: [0, 0, -0.18], lean: [60, 0], nod: [-20, 0], ...arms([0.04, -0.52, 0.32], [1, 0, 0]) }, { drop: -0.02, lean: [-4, 0], ...arms([0.04, -0.06, 0.56], [1, 0, 0]) },
    { drop: 0.14, root: [0, 0, -0.18], lean: [60, 0], nod: [-20, 0], ...arms([0.04, -0.52, 0.32], [1, 0, 0]) },
  ] }],
};
// Levantada turca: la pesa no baja nunca del techo.
const TGU = ([
  { axis: 'body', drop: 0.83, root: [0, 0, 0], lean: [-90, 0], rf: [0.2, 0.07, 0.44], rk: [0.2, 1, 0.2], lf: [-0.32, 0.08, 0.84], lk: [0, 1, 0], lt: [-0.2, 1, 0.3], lh: [-0.62, 0.05, -0.2], le: [0, 0, -1] },
  { axis: 'body', drop: 0.83, root: [0, 0, 0], lean: [-48, -34], rf: [0.2, 0.07, 0.44], rk: [0.2, 1, 0.2], lf: [-0.32, 0.08, 0.84], lk: [0, 1, 0], lt: [-0.2, 1, 0.3], lh: [-0.62, 0.05, -0.02], le: [-0.2, -1, -0.6] },
  { axis: 'body', drop: 0.82, root: [0, 0, 0], lean: [-26, -26], rf: [0.2, 0.07, 0.44], rk: [0.2, 1, 0.2], lf: [-0.32, 0.08, 0.84], lk: [0, 1, 0], lt: [-0.2, 1, 0.3], lh: [-0.56, 0.05, -0.34], le: [-0.3, 0, -1] },
  { axis: 'body', drop: 0.52, root: [0, 0, 0.04], lean: [-34, -44], rf: [0.2, 0.07, 0.44], rk: [0.2, 1, 0.2], lf: [-0.3, 0.08, 0.86], lk: [0, 1, 0], lt: [-0.2, 1, 0.3], lh: [-0.56, 0.05, -0.34], le: [-0.3, 0, -1] },
  { axis: 'body', drop: 0.36, root: [-0.04, 0, -0.02], lean: [4, -54], rf: [0.2, 0.07, 0.44], rk: [0.2, 1, 0.2], lf: [-0.16, 0.08, -0.46], lk: [-0.1, -1, 0.4], lt: [0, -0.3, -1], lh: [-0.62, 0.05, -0.04], le: [-0.3, 0, -1] },
  { axis: 'body', drop: 0.44, root: [0, 0, 0], lean: [0, 0], rf: [0.16, 0.07, 0.42], rk: [0, 1, 1], lf: [-0.14, 0.08, -0.46], lk: [0, -1, 0.4], lt: [0, -0.3, -1], lh: [-0.3, 0.92, 0.08], le: [-0.4, 0, -1] },
  { axis: 'body', drop: -0.02, root: [0, 0, 0.3], lean: [0, 0], rf: [0.13, 0.07, 0.32], rk: [0, 0, 1], lf: [-0.13, 0.07, 0.28], lk: [0, 0, 1], lt: [0, -0.35, 1], lh: [-0.26, 0.88, 0.32], le: [-0.4, 0, -1] },
] as Partial<Pose>[]).map((p) => armUp(at(p)));
const getUp: ExAnim = {
  base: TGU[0], camera: { yaw: -40, pitch: 14 }, scene: [{ t: 'bell', at: 'rh', off: [0.05, -0.06, -0.1] }], rest: 0.6, peak: 3,
  moves: [{ id: 'get-up', dur: 0.75, hold: 0.5, keys: TGU.slice(1) }, { id: 'get-up', dur: 0.6, keys: TGU.slice(1, -1).reverse() }],
};

// ── Al suelo y arriba ──
const TOE = onToes(0.1, 0.02, -0.78, -60);
const board = (tilt: number): Partial<Pose> => {
  const a = (tilt * Math.PI) / 180;
  return { drop: 0.95 - (TOE[1] + 0.9 * Math.sin(a)), root: [0, 0, TOE[2] + 0.9 * Math.cos(a)], lean: [90 - tilt, 0], nod: [-12, 0], ...feet(TOE, [0, -1, 0.2]), toes: [-60, -60] };
};
const dbFloor = (y = 0.09) => arms([0.24, y, 0.4], [0.5, 0.2, -1]);
const HANDS: Partial<Pose> = { lw: [0, -0.1, 1], rw: [0, -0.1, 1] };
const SQUAT_IN = (y: number): Partial<Pose> => ({ drop: 0.5, root: [0, 0, 0.0], lean: [70, 0], nod: [-20, 0], ...feet([0.2, 0.07, 0.12], [0.3, 0, 1]), toes: [0, 0], ...dbFloor(y) });
const TALL: Partial<Pose> = { drop: -0.02, root: [0, 0, 0.12], lean: [0, 0], ...feet([0.16, 0.07, 0.12]), toes: [0, 0] };
const SIDES = arms([0.24, 0.86, 0.14]);
const SHOULDERS = arms([0.26, 1.46, 0.22], [0.4, -1, 0.4]);
const OVER = arms([0.24, 1.98, 0.12], [1, 0, 0]);
const STANDING = at({ ...TALL, ...SIDES });
const manMaker: ExAnim = {
  base: STANDING, camera: { yaw: -76, pitch: 8 }, scene: DUMBBELLS, rest: 0.4, peak: 1,
  moves: [{ id: 'man-maker', dur: 0.4, times: [0.45, 0.35, 0.45, 0.4, 0.4, 0.3, 0.4, 0.3, 0.35, 0.45, 0.5, 0.45], keys: [
    SQUAT_IN(0.09), { ...board(18), ...dbFloor() }, { ...board(5), ...dbFloor() }, { ...board(18), ...dbFloor() },
    { ...board(18), ...dbFloor(), rh: [0.26, 0.42, 0.2], re: [0.2, 1, -1] }, { ...board(18), ...dbFloor() }, { ...board(18), ...dbFloor(), lh: [-0.26, 0.42, 0.2], le: [-0.2, 1, -1] }, { ...board(18), ...dbFloor() },
    SQUAT_IN(0.09), { ...TALL, ...SHOULDERS }, { ...TALL, ...OVER }, { ...TALL, ...SHOULDERS },
  ] }],
};
const devilPress: ExAnim = {
  base: STANDING, camera: { yaw: -76, pitch: 8 }, scene: NEUTRAL, rest: 0.4, peak: 6,
  moves: [{ id: 'devil-press', dur: 0.4, times: [0.45, 0.35, 0.45, 0.4, 0.35, 0.3, 0.45, 0.5], keys: [
    SQUAT_IN(0.09), { ...board(18), ...dbFloor() }, { ...board(5), ...dbFloor() }, { ...board(18), ...dbFloor() }, SQUAT_IN(0.09),
    { drop: 0.18, root: [0, 0, -0.06], lean: [58, 0], ...feet([0.2, 0.07, 0.12], [0.3, 0, 1]), toes: [0, 0], ...arms([0.12, 0.5, 0.06], [0.6, 0, -1]) },
    { ...TALL, ...OVER, ...feet([0.2, 0.07, 0.12]) }, { ...TALL, ...SIDES },
  ] }],
};
const burpee: ExAnim = {
  base: STANDING, camera: { yaw: -80, pitch: 7 }, rest: 0.2, peak: 1,
  moves: [{ id: 'burpee', dur: 0.36, times: [0.38, 0.3, 0.3, 0.3, 0.32, 0.28, 0.28, 0.3], keys: [
    { ...SQUAT_IN(0.05), ...HANDS }, { ...board(18), ...dbFloor(0.05), ...HANDS }, { ...board(5), ...dbFloor(0.05), ...HANDS }, { ...board(18), ...dbFloor(0.05), ...HANDS }, { ...SQUAT_IN(0.05), ...HANDS },
    { drop: -0.34, root: [0, 0, 0.12], lean: [0, 0], ...feet([0.12, 0.4, 0.12]), toes: [-55, -55], ...arms([0.2, 2.3, 0.14], [1, 0, 0]), lw: [0, 1, 0], rw: [0, 1, 0] },
    { ...TALL, drop: 0.16, lean: [16, 0], ...arms([0.22, 0.98, 0.4]), ...HANDS }, { ...TALL, ...SIDES, lw: [0, -1, 0.2], rw: [0, -1, 0.2] },
  ] }],
};
// Sprawl: de la guardia tira las piernas atrás, cadera al suelo, y vuelve.
const FIGHT = at({ ...GUARD, ...feet([0.16, 0.07, 0]), lf: [-0.16, 0.07, 0.24], rf: [0.16, 0.07, -0.12], yaw: 14, hip: 14, drop: 0.1, lean: [14, 0], hands: 'world', ...arms([0.12, 1.42, 0.42], [0.3, -1, 0]), toes: [0, 0] });
/** El salto: las manos aguantan y los pies van por el aire. */
const HOP: Partial<Pose> = { yaw: 0, hip: 0, drop: 0.42, root: [0, 0, -0.14], lean: [76, 0], nod: [-24, 0], ...dbFloor(0.05), ...HANDS, ...feet([0.2, 0.3, -0.56], [0, -0.6, 1]), toes: [-60, -60] };
const sprawl: ExAnim = {
  base: FIGHT, camera: { yaw: -80, pitch: 7 }, rest: 0.5, peak: 2,
  moves: [{ id: 'sprawl', dur: 0.3, times: [0.26, 0.14, 0.16, 0.18, 0.18, 0.36], keys: [
    { yaw: 0, hip: 0, drop: 0.46, root: [0, 0, -0.1], lean: [64, 0], ...dbFloor(0.05), ...HANDS },
    HOP,
    { yaw: 0, hip: 0, drop: 0.72, root: [0, 0, -0.1], lean: [52, 0], nod: [-34, 0], arch: [-0.04, -0.02], ...dbFloor(0.05), ...HANDS, ...feet([0.24, 0.1, -0.97], [0, -1, 0.2]), toes: [-60, -60] },
    HOP, { yaw: 0, hip: 0, drop: 0.46, root: [0, 0, -0.1], lean: [64, 0], ...dbFloor(0.05), ...HANDS }, { ...FIGHT, lw: [0, 1, 0.3], rw: [0, 1, 0.3] },
  ] }],
};

// ── Paseos y cuerdas ──
const carryOf = (scene: Thing[], more: Partial<Pose> = {}): ExAnim => ({
  ...walk(torso({ drop: 0, lean: [2, 0], ...arms([0.27, -0.61, 0.02]), ...more }), { step: 0.2, lift: 0.08, dur: 0.36 }), camera: { yaw: -66, pitch: 7 }, scene,
});
const carry = carryOf(NEUTRAL);
const suitcase = carryOf([{ t: 'db', at: 'rh', grip: 'n' }], { lh: [-0.26, -0.58, 0.02] });
/** Las cuerdas de batalla: de cada mano al anclaje del suelo. */
const ROPES: Thing[] = [{ t: 'rope', a: [-0.08, 0.05, 1.7], b: on('lh') }, { t: 'rope', a: [0.08, 0.05, 1.7], b: on('rh') }];
const ROPE_BASE = torso({ ...feet([0.2, 0.07, 0]), feet: [14, 14], drop: 0.16, root: [0, 0, -0.1], lean: [24, 0], nod: [-14, 0], ...arms([0.2, -0.36, 0.42], [0.6, -1, -0.2]) });
const UPH: V3 = [0.2, -0.08, 0.5], DNH: V3 = [0.2, -0.5, 0.32], neg = (v: V3): V3 => [-v[0], v[1], v[2]];
const ropesOf = (keys: Partial<Pose>[], dur: number, camera = { yaw: -62, pitch: 8 }): ExAnim => ({ base: ROPE_BASE, camera, scene: ROPES, moves: [{ id: 'ropes', dur, loop: true, keys }] });
const ropeWaves = ropesOf([{ lh: neg(UPH), rh: DNH }, { lh: neg(DNH), rh: UPH }], 0.24);
const ropeDouble = ropesOf([{ lh: neg(UPH), rh: UPH, drop: 0.12 }, { lh: neg(DNH), rh: DNH, drop: 0.2 }], 0.28);
const ropeSlam = ropesOf([{ ...arms([0.18, 0.36, 0.38], [1, -0.4, 0]), drop: -0.02, root: [0, 0, 0], lean: [2, 0], nod: [0, 0] }, { ...arms([0.2, -0.42, 0.4], [0.6, -1, -0.2]), drop: 0.28, root: [0, 0, -0.16], lean: [44, 0] }], 0.42);
const circle = (a: number): V3 => [0.28 + 0.15 * Math.cos(a), -0.3 + 0.15 * Math.sin(a), 0.42];
const ropeCircles = ropesOf([0, 1, 2, 3].map((i) => ({ rh: circle((i * Math.PI) / 2), lh: neg(circle((i * Math.PI) / 2)) })), 0.17, { yaw: -40, pitch: 8 });

export const POWER = {
  clean, cleanPull, cleanPress, snatch, ballSlam, chestThrow, rotationalThrow, wallBall, sledPush, sledDrag, tireFlip, sledgehammer, bandPunch, shadow,
  swing, getUp, manMaker, devilPress, burpee, sprawl, carry, suitcase, ropeWaves, ropeDouble, ropeSlam, ropeCircles,
} satisfies Record<string, ExAnim>;
